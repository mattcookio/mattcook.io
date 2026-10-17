import { notes } from '$lib/notes';
export const prerender = true;
export const trailingSlash = 'always';
export function load() {
	return { notes };
}
