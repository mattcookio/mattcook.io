import * as privateEnv from '$env/static/private';
const env = privateEnv as Record<string, string | undefined>;
import { notes } from '$lib/notes';
import { error } from '@sveltejs/kit';
import sanitizeHtml from 'sanitize-html';

interface GhostPost {
	slug: string;
	title: string;
	published_at: string;
	custom_excerpt: string | null;
	excerpt: string;
	html?: string;
}
const configured = () => Boolean(env.GHOST_URL && env.GHOST_CONTENT_API_KEY);
async function ghostRequest(path: string) {
	const url = new URL(`${env.GHOST_URL!.replace(/\/$/, '')}/ghost/api/content/${path}`);
	url.searchParams.set('key', env.GHOST_CONTENT_API_KEY!);
	url.searchParams.set('formats', 'html');
	url.searchParams.set('limit', 'all');
	const response = await fetch(url, {
		headers: { 'Accept-Version': 'v6.0', 'X-Forwarded-Proto': 'https' },
		signal: AbortSignal.timeout(15000)
	});
	if (response.status === 404) error(404, 'Note not found');
	if (!response.ok) throw new Error(`Ghost content request failed (${response.status}).`);
	return (await response.json()) as { posts: GhostPost[] };
}
function summarize(post: GhostPost) {
	return {
		slug: post.slug,
		title: post.title,
		date: post.published_at.slice(0, 10),
		description: post.custom_excerpt || post.excerpt
	};
}
export async function publishedNotes() {
	if (!configured()) return notes;
	const result = await ghostRequest('posts/');
	return result.posts.map(summarize).sort((a, b) => b.date.localeCompare(a.date));
}
export async function loadNote(slug: string) {
	if (!configured()) {
		const note = notes.find((note) => note.slug === slug);
		if (!note) error(404, 'Note not found');
		return { note, html: null };
	}
	const result = await ghostRequest(`posts/slug/${encodeURIComponent(slug)}/`);
	const post = result.posts[0];
	if (!post) error(404, 'Note not found');
	return {
		note: summarize(post),
		html: sanitizeHtml(post.html ?? '', {
			allowedTags: [
				...sanitizeHtml.defaults.allowedTags,
				'img',
				'figure',
				'figcaption',
				'iframe',
				'video',
				'source'
			],
			allowedAttributes: {
				...sanitizeHtml.defaults.allowedAttributes,
				'*': ['class', 'id'],
				img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading'],
				iframe: ['src', 'title', 'width', 'height', 'allowfullscreen', 'loading'],
				video: ['src', 'poster', 'controls', 'width', 'height'],
				source: ['src', 'type']
			},
			allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'],
			allowProtocolRelative: false
		})
	};
}
