<script lang="ts">
	import { palette, rows } from '#lib/portrait-pixels.ts';
	const pixels = rows.flatMap((row, y) =>
		[...row].flatMap((key, x) => (palette[key] ? [{ x, y, color: palette[key] }] : []))
	);
</script>

{#each pixels as pixel (`${pixel.x},${pixel.y}`)}
	<rect x={pixel.x} y={pixel.y} width="1" height="1" fill={pixel.color} />
{/each}
<g class="eyes-closed">
	<path d="M6 19h2v3H6zM16 19h2v3h-2z" fill="#f8be89" />
	<path d="M6 21h2v1H6zM16 21h2v1h-2z" fill="#30241f" />
</g>

<style>
	.eyes-closed {
		visibility: hidden;
		animation: blink 7.3s step-end infinite;
	}

	@keyframes blink {
		0%,
		46%,
		49%,
		100% {
			visibility: hidden;
		}
		47% {
			visibility: visible;
		}
	}

	:global([data-page-hidden='true']) .eyes-closed {
		animation-play-state: paused;
	}

	@media (prefers-reduced-motion: reduce) {
		.eyes-closed {
			animation: none;
		}
	}
</style>
