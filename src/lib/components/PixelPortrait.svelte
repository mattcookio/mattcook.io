<script lang="ts">
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import PixelHead from './PixelHead.svelte';

	let { mouthOpen = false, blinkEnabled = true } = $props();
	const id = $props.id();
	const blinkClip = `${id}-blink`;
	const biteClip = `${id}-bite`;
	let blinking = $state(false);
	let canBlink = $state(false);
	const expression = $derived(mouthOpen ? 'bite' : blinking ? 'blink' : 'neutral');

	onMount(() => {
		const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
		function syncVisibility() {
			canBlink = !document.hidden && !motion.matches;
		}
		syncVisibility();
		document.addEventListener('visibilitychange', syncVisibility);
		motion.addEventListener('change', syncVisibility);
		return () => {
			document.removeEventListener('visibilitychange', syncVisibility);
			motion.removeEventListener('change', syncVisibility);
		};
	});

	$effect(() => {
		if (!blinkEnabled || !canBlink) {
			blinking = false;
			return;
		}
		let timer: ReturnType<typeof setTimeout>;
		function scheduleBlink() {
			// The blink timing is independent of the game's apple placement.
			const [random] = crypto.getRandomValues(new Uint32Array(1));
			timer = setTimeout(
				() => {
					blinking = true;
					timer = setTimeout(() => {
						blinking = false;
						scheduleBlink();
					}, 125);
				},
				3200 + (random / 2 ** 32) * 5300
			);
		}
		scheduleBlink();
		return () => clearTimeout(timer);
	});
</script>

<svg
	class="portrait"
	viewBox="0 0 30 37"
	role="img"
	aria-label="Pixel portrait of Matt Cook with brown hair and glasses"
	data-expression={expression}
	shape-rendering="crispEdges"
	xmlns="http://www.w3.org/2000/svg"
>
	<PixelHead />
	<defs>
		<clipPath id={blinkClip}>
			<path d="M4 18h5v4H4zM13 18h6v5h-6z" />
		</clipPath>
		<clipPath id={biteClip}>
			<path d="M6 27h13v7H6z" />
		</clipPath>
	</defs>
	<image
		href={asset('images/portrait-blink.png')}
		clip-path={`url(#${blinkClip})`}
		width="30"
		height="37"
		style:opacity={expression === 'blink' ? 1 : 0}
	/>
	<image
		href={asset('images/portrait-bite.png')}
		clip-path={`url(#${biteClip})`}
		width="30"
		height="37"
		style:opacity={expression === 'bite' ? 1 : 0}
	/>
</svg>

<style>
	image {
		image-rendering: pixelated;
	}
</style>
