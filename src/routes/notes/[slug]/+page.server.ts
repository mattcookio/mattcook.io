import { publishedNotes, loadNote } from '$lib/server/note-content';
export const prerender = 'auto';
export const trailingSlash = 'always';
export async function entries() {
	return (await publishedNotes()).map(({ slug }) => ({ slug }));
}
export async function load({ params }: { params: { slug: string } }) {
	return loadNote(params.slug);
}
