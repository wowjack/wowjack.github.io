import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	getNoteBySlug,
	isValidNoteSlug,
	listNotes,
	parseNoteSource,
	renderMarkdown
} from '../../src/lib/server/notes';

const REAL_NOTES_DIR = path.resolve(process.cwd(), 'src/content/notes');

describe('notes frontmatter and slug validation', () => {
	it('parses valid frontmatter and body content', () => {
		const raw = [
			'---',
			'title: "Example Note"',
			'summary: "Concise note summary."',
			'topics: [Rust, WebAssembly]',
			'draft: false',
			'order: 5',
			'---',
			'',
			'## Heading',
			'',
			'Body text.'
		].join('\n');

		const parsed = parseNoteSource(raw, 'example.md');
		expect(parsed.frontmatter).toEqual({
			title: 'Example Note',
			summary: 'Concise note summary.',
			topics: ['Rust', 'WebAssembly'],
			draft: false,
			order: 5
		});
		expect(parsed.body).toContain('## Heading');
	});

	it('rejects missing frontmatter blocks and missing required fields', () => {
		expect(() => parseNoteSource('# No frontmatter', 'bad.md')).toThrow(/Missing frontmatter/);
		expect(() =>
			parseNoteSource('---\nsummary: "Only summary"\n---\nBody', 'missing-title.md')
		).toThrow(/Missing required "title"/);
		expect(() =>
			parseNoteSource('---\ntitle: "Only title"\n---\nBody', 'missing-summary.md')
		).toThrow(/Missing required "summary"/);
		expect(() =>
			parseNoteSource('---\ntitle: "T"\nsummary: "S"\ndraft: maybe\n---\nBody', 'invalid-draft.md')
		).toThrow(/Invalid boolean "draft"/);
		expect(() =>
			parseNoteSource('---\ntitle: "T"\nsummary: "S"\norder: abc\n---\nBody', 'invalid-order.md')
		).toThrow(/Invalid integer "order"/);
	});

	it('rejects path-traversal and malformed slugs', async () => {
		expect(isValidNoteSlug('gpu_passthrough')).toBe(true);
		expect(isValidNoteSlug('rust-to-wasm')).toBe(true);
		expect(isValidNoteSlug('../etc/passwd')).toBe(false);
		expect(isValidNoteSlug('nested/slug')).toBe(false);
		expect(isValidNoteSlug('')).toBe(false);

		const traversalAttempt = await getNoteBySlug('../package', { notesDir: REAL_NOTES_DIR });
		expect(traversalAttempt).toBeNull();
	});
});

describe('markdown rendering and repository notes inventory', () => {
	it('renders dual-theme Shiki syntax highlighting and falls back on unknown languages', async () => {
		const html = await renderMarkdown('```rust\nfn main() {}\n```\n\n```unknownlang\nhello\n```');
		expect(html).toContain('class="shiki');
		expect(html).toContain('--shiki-dark');
		expect(html).toContain('--shiki-light');
		expect(html).toContain('hello');
	});

	it('excludes draft notes by default and includes them when requested', async () => {
		const published = await listNotes({ includeDrafts: false, notesDir: REAL_NOTES_DIR });
		const slugs = published.map((n) => n.slug);

		expect(slugs).toEqual([
			'gpu_passthrough',
			'rust-to-wasm',
			'html-syntax-highlighting',
			'paper_search'
		]);
		expect(slugs).not.toContain('bevy-wasm');
		expect(slugs).not.toContain('musings');

		const allNotes = await listNotes({ includeDrafts: true, notesDir: REAL_NOTES_DIR });
		expect(allNotes.length).toBeGreaterThan(published.length);

		const draftLookup = await getNoteBySlug('bevy-wasm', {
			includeDrafts: false,
			notesDir: REAL_NOTES_DIR
		});
		expect(draftLookup).toBeNull();

		const gpuNote = await getNoteBySlug('gpu_passthrough', {
			includeDrafts: false,
			notesDir: REAL_NOTES_DIR
		});
		expect(gpuNote).not.toBeNull();
		expect(gpuNote?.html).toContain('vfio-pci');
	});
});
