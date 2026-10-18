<script lang="ts">
	import { resolve } from '$app/paths';
	import { noteModules, formatNoteDate, type NoteMetadata } from '#lib/notes.ts';
	let { data }: { data: { note: NoteMetadata & { slug: string } } } = $props();
	const Content = $derived(noteModules[`/src/content/notes/${data.note.slug}.md`].default);
</script>

<svelte:head
	><title>{data.note.title} — Matt Cook</title><meta
		name="description"
		content={data.note.description ?? data.note.title}
	/></svelte:head
>
<article class="writing">
	<a class="back-link" href={`${resolve('/')}notes/`}>← Notes</a>
	<header class="writing-heading">
		<time datetime={data.note.date}>{formatNoteDate(data.note.date)}</time>
		<h1>{data.note.title}</h1>
	</header>
	<div class="prose"><Content /></div>
</article>
