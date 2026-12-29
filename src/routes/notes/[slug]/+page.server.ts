import { error } from '@sveltejs/kit';
import { getNoteBySlug, listNotes } from '$lib/server/notes';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = async () => {
	const notes = await listNotes({ includeDrafts: false });
	return notes.map((note) => ({ slug: note.slug }));
};

export const load: PageServerLoad = async ({ params }) => {
	const note = await getNoteBySlug(params.slug, { includeDrafts: false });
	if (!note) {
		error(404, `Note "${params.slug}" not found.`);
	}
	return { note };
};
