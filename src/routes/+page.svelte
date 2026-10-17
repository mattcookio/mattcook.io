<script lang="ts">
	import PixelPortrait from '$lib/components/PixelPortrait.svelte';
	import { emailRaw } from '$lib/contact';

	function handleShortcut(event: KeyboardEvent) {
		if (
			event.defaultPrevented ||
			event.repeat ||
			event.isComposing ||
			event.ctrlKey ||
			event.metaKey ||
			event.altKey ||
			event.shiftKey
		)
			return;
		const target = event.target;
		if (
			target instanceof Element &&
			target.closest(
				'input, textarea, select, button, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'
			)
		)
			return;
		const key = event.key.toLowerCase();
		if (!['n', 'e', 'g', 'l'].includes(key)) return;
		const link = document.querySelector<HTMLAnchorElement>(`a[data-shortcut="${key}"]`);
		if (link) {
			event.preventDefault();
			link.click();
		}
	}
</script>

<svelte:window onkeydown={handleShortcut} />

<svelte:head>
	<title>Matt Cook</title>
	<meta
		name="description"
		content="Matt Cook, a software engineer and musician rooted in Kansas City. People, thoughtful software, good music, and a sense of humor."
	/>
</svelte:head>

<section class="smalltalk" aria-labelledby="intro-title">
	<div class="face"><PixelPortrait /></div>
	<h1 id="intro-title">Hey. I’m Matt.</h1>
	<p>
		I’m Matt, a software engineer and musician rooted in Kansas City. I care about people,
		thoughtful software, good music, and keeping a sense of humor along the way.
	</p>
	<nav class="links" aria-label="Notes and contact links">
		<a href="/notes/" data-shortcut="n" aria-keyshortcuts="n" aria-label="Notes" title="Notes (N)"
			>[N]otes</a
		>
		<a
			href={`mailto:${emailRaw}`}
			data-shortcut="e"
			aria-keyshortcuts="e"
			aria-label="Email"
			title="Email (E)"><span class="shortcut">[E]</span>mail</a
		>
		<a
			href="https://github.com/mattcookio"
			target="_blank"
			rel="noreferrer"
			data-shortcut="g"
			aria-keyshortcuts="g"
			aria-label="GitHub"
			title="GitHub (G)"><span class="shortcut">[G]</span>itHub</a
		>
		<a
			href="https://linkedin.com/in/mattcookxyz"
			target="_blank"
			rel="noreferrer"
			data-shortcut="l"
			aria-keyshortcuts="l"
			aria-label="LinkedIn"
			title="LinkedIn (L)"><span class="shortcut">[L]</span>inkedIn</a
		>
	</nav>
</section>
