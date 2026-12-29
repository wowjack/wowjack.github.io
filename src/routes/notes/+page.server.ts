import { listNotes } from '$lib/server/notes';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const notes = await listNotes({ includeDrafts: false });
	const topicSet = new Set<string>();
	for (const note of notes) {
		for (const topic of note.topics) {
			topicSet.add(topic);
		}
	}
	const topics = [...topicSet].sort((a, b) => a.localeCompare(b));
	return { notes, topics };
};
