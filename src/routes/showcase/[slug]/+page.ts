import { error } from '@sveltejs/kit';
import { getShowcaseBySlug, showcases } from '$lib/data/showcases';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => {
	return showcases.map((item) => ({ slug: item.slug }));
};

export const load: PageLoad = ({ params }) => {
	const showcase = getShowcaseBySlug(params.slug);
	if (!showcase) {
		error(404, `Unknown showcase "${params.slug}".`);
	}
	return { showcase };
};
