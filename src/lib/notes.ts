import type { Component } from 'svelte';

export interface NoteMetadata {
	title: string;
	date: string;
	description?: string;
	published?: boolean;
}
export interface NoteModule {
	metadata: NoteMetadata;
	default: Component;
}
export const noteModules = import.meta.glob<NoteModule>('/src/content/notes/*.md', { eager: true });

export const notes = Object.entries(noteModules)
	.filter(([, note]) => note.metadata.published !== false)
	.map(([path, note]) => {
		const slug = path.split('/').at(-1)!.replace(/\.md$/, '');
		const { title, date, description } = note.metadata;
		if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
			throw new Error(`Note ${slug} needs a title and a YYYY-MM-DD date.`);
		}
		return { slug, title, date, description };
	})
	.sort((a, b) => b.date.localeCompare(a.date));

export function formatNoteDate(date: string) {
	return new Intl.DateTimeFormat('en-US', {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
		timeZone: 'UTC'
	}).format(new Date(`${date}T00:00:00Z`));
}
