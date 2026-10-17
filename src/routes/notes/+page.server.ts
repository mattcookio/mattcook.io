import { publishedNotes } from '$lib/server/note-content';
export const prerender = true;
export const trailingSlash = 'always';
export async function load() {
	return { notes: await publishedNotes() };
}
