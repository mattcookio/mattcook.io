<script lang="ts">
	import { noteModules, formatNoteDate } from '$lib/notes';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	const Content = $derived(noteModules[`/src/content/notes/${data.note.slug}.md`]?.default);
</script>

<svelte:head
	><title>{data.note.title} — Matt Cook</title><meta
		name="description"
		content={data.note.description ?? data.note.title}
	/></svelte:head
>
<article class="writing">
	<a class="back-link" href="/notes/">← Notes</a>
	<header class="writing-heading">
		<time datetime={data.note.date}>{formatNoteDate(data.note.date)}</time>
		<h1>{data.note.title}</h1>
	</header>
	<div class="prose">
		{#if data.html !== null}<!-- Ghost HTML is sanitized on the server before being returned. -->
			<!-- eslint-disable-next-line svelte/no-at-html-tags -->
			{@html data.html}{:else if Content}<Content />{/if}
	</div>
</article>
