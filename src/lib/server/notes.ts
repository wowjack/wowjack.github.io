import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Marked } from 'marked';
import { createHighlighter, type Highlighter } from 'shiki';

export interface NoteFrontmatter {
	title: string;
	summary: string;
	topics: readonly string[];
	draft: boolean;
	order: number;
}

export interface NoteSummary extends NoteFrontmatter {
	slug: string;
}

export interface NoteDocument extends NoteSummary {
	html: string;
}

const SLUG_PATTERN = /^[a-z0-9_-]+$/;
const NOTES_DIR = path.resolve(process.cwd(), 'src/content/notes');

const SUPPORTED_LANGS = [
	'bash',
	'css',
	'html',
	'ini',
	'javascript',
	'json',
	'plaintext',
	'rust',
	'toml',
	'typescript',
	'xml'
] as const;

type SupportedLang = (typeof SUPPORTED_LANGS)[number];

const LANG_ALIASES: Record<string, SupportedLang> = {
	js: 'javascript',
	ts: 'typescript',
	sh: 'bash',
	shell: 'bash',
	text: 'plaintext',
	txt: 'plaintext'
};

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
	if (!highlighterPromise) {
		highlighterPromise = createHighlighter({
			themes: ['github-dark-default', 'github-light-default'],
			langs: [...SUPPORTED_LANGS]
		});
	}
	return highlighterPromise;
}

function resolveLanguage(rawLang: string | undefined): SupportedLang {
	const cleaned = (rawLang ?? '').trim().toLowerCase();
	if (!cleaned) return 'plaintext';
	if (cleaned in LANG_ALIASES) return LANG_ALIASES[cleaned];
	if ((SUPPORTED_LANGS as readonly string[]).includes(cleaned)) {
		return cleaned as SupportedLang;
	}
	return 'plaintext';
}

/**
 * Validate a note slug to prevent path traversal or malformed route lookups.
 */
export function isValidNoteSlug(slug: string): boolean {
	return SLUG_PATTERN.test(slug);
}

/**
 * Parse strict frontmatter (`--- ... ---`) and markdown body from a raw note string.
 */
export function parseNoteSource(
	raw: string,
	sourceLabel = 'note'
): {
	frontmatter: NoteFrontmatter;
	body: string;
} {
	const normalized = raw.replace(/\r\n/g, '\n');
	const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);
	if (!match) {
		throw new Error(`Missing frontmatter block in ${sourceLabel}.`);
	}

	const [, rawHeader, body] = match;
	const fields = new Map<string, string>();

	for (const line of rawHeader.split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const colonIdx = trimmed.indexOf(':');
		if (colonIdx <= 0) {
			throw new Error(`Invalid frontmatter line "${trimmed}" in ${sourceLabel}.`);
		}
		const key = trimmed.slice(0, colonIdx).trim();
		let value = trimmed.slice(colonIdx + 1).trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}
		fields.set(key, value);
	}

	const title = fields.get('title')?.trim();
	if (!title) {
		throw new Error(`Missing required "title" frontmatter in ${sourceLabel}.`);
	}

	const summary = fields.get('summary')?.trim();
	if (!summary) {
		throw new Error(`Missing required "summary" frontmatter in ${sourceLabel}.`);
	}

	const rawTopics = fields.get('topics') ?? '';
	const topics = rawTopics
		.replace(/^\[|\]$/g, '')
		.split(',')
		.map((item) => item.trim().replace(/^['"]|['"]$/g, ''))
		.filter((item) => item.length > 0);

	const rawDraft = fields.get('draft')?.toLowerCase() ?? 'false';
	if (rawDraft !== 'true' && rawDraft !== 'false') {
		throw new Error(`Invalid boolean "draft" value "${rawDraft}" in ${sourceLabel}.`);
	}

	const rawOrder = fields.get('order') ?? '100';
	const order = Number.parseInt(rawOrder, 10);
	if (!Number.isFinite(order)) {
		throw new Error(`Invalid integer "order" value "${rawOrder}" in ${sourceLabel}.`);
	}

	return {
		frontmatter: {
			title,
			summary,
			topics,
			draft: rawDraft === 'true',
			order
		},
		body: body.trim()
	};
}

/**
 * Render markdown body to HTML with dual-theme build-time Shiki syntax highlighting.
 */
export async function renderMarkdown(markdown: string): Promise<string> {
	const highlighter = await getHighlighter();
	const marked = new Marked({
		gfm: true,
		breaks: false,
		renderer: {
			code({ text, lang }) {
				const resolvedLang = resolveLanguage(lang);
				return highlighter.codeToHtml(text, {
					lang: resolvedLang,
					themes: {
						dark: 'github-dark-default',
						light: 'github-light-default'
					},
					defaultColor: false
				});
			}
		}
	});

	const rendered = await marked.parse(markdown);
	return rendered;
}

export async function listNotes(options?: {
	includeDrafts?: boolean;
	notesDir?: string;
}): Promise<NoteSummary[]> {
	const includeDrafts = options?.includeDrafts ?? false;
	const dir = options?.notesDir ?? NOTES_DIR;
	const entries = await readdir(dir, { withFileTypes: true });
	const summaries: NoteSummary[] = [];

	for (const entry of entries) {
		if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
		const slug = entry.name.slice(0, -3);
		if (!isValidNoteSlug(slug)) {
			throw new Error(`Invalid note filename "${entry.name}".`);
		}
		const fullPath = path.join(dir, entry.name);
		const raw = await readFile(fullPath, 'utf8');
		const { frontmatter } = parseNoteSource(raw, entry.name);
		if (!includeDrafts && frontmatter.draft) continue;
		summaries.push({ slug, ...frontmatter });
	}

	summaries.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
	return summaries;
}

export async function getNoteBySlug(
	slug: string,
	options?: { includeDrafts?: boolean; notesDir?: string }
): Promise<NoteDocument | null> {
	if (!isValidNoteSlug(slug)) return null;
	const includeDrafts = options?.includeDrafts ?? false;
	const dir = options?.notesDir ?? NOTES_DIR;
	const filePath = path.join(dir, `${slug}.md`);

	let raw: string;
	try {
		raw = await readFile(filePath, 'utf8');
	} catch (err) {
		if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
			return null;
		}
		throw err;
	}

	const { frontmatter, body } = parseNoteSource(raw, `${slug}.md`);
	if (!includeDrafts && frontmatter.draft) {
		return null;
	}

	const html = await renderMarkdown(body);
	return {
		slug,
		...frontmatter,
		html
	};
}
