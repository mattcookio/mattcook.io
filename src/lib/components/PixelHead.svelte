<script lang="ts">
	import { palette, rows } from '#lib/portrait-pixels.ts';
	const pixels = rows.flatMap((row, y) =>
		[...row].flatMap((key, x) => (palette[key] ? [{ x, y, color: palette[key] }] : []))
	);
</script>

{#each pixels as pixel (`${pixel.x},${pixel.y}`)}
	<rect x={pixel.x} y={pixel.y} width="1" height="1" fill={pixel.color} />
{/each}
