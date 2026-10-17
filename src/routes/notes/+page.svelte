<script lang="ts">
	import { formatNoteDate } from '$lib/notes';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
</script>

<svelte:head
	><title>Notes — Matt Cook</title><meta
		name="description"
		content="Notes by Matt Cook. Software, music, people, and whatever else comes to mind."
	/></svelte:head
>
<div class="writing">
	<a class="back-link" href="/">← Matt Cook</a>
	<header class="writing-heading">
		<h1>Notes</h1>
		<p>Ranting, raving, and thinking out loud.</p>
	</header>
	{#if data.notes.length}
		<ul class="note-list">
			{#each data.notes as note}<li>
					<a href={`/notes/${note.slug}/`}
						><time datetime={note.date}>{formatNoteDate(note.date)}</time>
						<div>
							<h2>{note.title}</h2>
							{#if note.description}<p>{note.description}</p>{/if}
						</div></a
					>
				</li>{/each}
		</ul>
	{:else}
		<p class="empty-notes">Nothing here yet. A few thoughts are still taking shape.</p>
	{/if}
</div>
