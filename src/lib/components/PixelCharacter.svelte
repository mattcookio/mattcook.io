<script lang="ts">
	import { onMount } from 'svelte';
	import { bodies, BODY_HEIGHT, BODY_WIDTH } from '#lib/body-pixels.ts';
	import PixelHead from './PixelHead.svelte';

	const id = $props.id();
	const clipId = `${id}-body`;
	const bodyY = 36;
	let settled = $state(0);
	let rolling = $state(false);
	const sequence = bodies.map((_, index) => index);
	let position = $state(0);
	const direction = 1;
	let hidden = $state(false);
	let frame = 0;
	let reduceMotion: MediaQueryList | undefined;
	const orbit = $derived.by(() => {
		const currentPosition = rolling ? position : sequence.indexOf(settled);
		return sequence
			.map((index, slot) => {
				const angle = ((slot - currentPosition) / sequence.length) * Math.PI * 2 * direction;
				const depth = Math.cos(angle);
				const front = Math.max(0, depth);
				return {
					body: bodies[index],
					// Travel around a horizontal circle in depth; the cells never scale.
					x: Math.round(Math.sin(angle) * 26),
					depth,
					opacity: front ** 12
				};
			})
			.sort((a, b) => a.depth - b.depth);
	});

	function pickOther(index: number) {
		const pick = Math.floor(Math.random() * (bodies.length - 1));
		return pick >= index ? pick + 1 : pick;
	}

	let hovering = false;
	let keyboardFocused = false;
	let settling = false;
	let velocity = 0;
	let travelDirection = 1;
	let speedFactor = 1;
	let previousTime = 0;
	let stopStarted = 0;
	let stopFrom = 0;
	let stopTo = 0;
	let stopDuration = 450;
	const speed = 3.2 / 1000;

	function finish() {
		cancelAnimationFrame(frame);
		settled =
			sequence[((Math.round(position) % sequence.length) + sequence.length) % sequence.length];
		rolling = false;
		settling = false;
		velocity = 0;
		position = 0;
	}

	function tick(now: number) {
		const elapsed = Math.min(now - previousTime, 40);
		previousTime = now;
		if (settling) {
			const progress = Math.min((now - stopStarted) / stopDuration, 1);
			position = stopFrom + (stopTo - stopFrom) * (1 - (1 - progress) ** 3);
			velocity = (3 * (stopTo - stopFrom) * (1 - progress) ** 2) / stopDuration;
			if (progress === 1) {
				finish();
				return;
			}
		} else {
			velocity +=
				(speed * speedFactor * travelDirection - velocity) * (1 - Math.exp(-elapsed / 140));
			position += velocity * elapsed;
		}
		frame = requestAnimationFrame(tick);
	}

	function startCycle() {
		if (reduceMotion?.matches) {
			settled = pickOther(settled);
			return;
		}
		if (rolling) {
			settling = false;
			return;
		}
		position = sequence.indexOf(settled);
		velocity = 0;
		settling = false;
		rolling = true;
		previousTime = performance.now();
		frame = requestAnimationFrame(tick);
	}

	function stopCycle(nearest = false) {
		if (!rolling || settling) return;
		settling = true;
		stopFrom = position;
		const sign = Math.abs(velocity) > 0.0001 ? Math.sign(velocity) : travelDirection;
		const projected = position + sign * Math.max((Math.abs(velocity) * 450) / 3, 0.15);
		stopTo = nearest
			? Math.round(position + velocity * 90)
			: sign > 0
				? Math.ceil(projected)
				: Math.floor(projected);
		stopDuration = Math.min(
			650,
			Math.max(280, (3 * Math.abs(stopTo - stopFrom)) / Math.max(Math.abs(velocity), 0.001))
		);
		stopStarted = performance.now();
	}

	function onPointerEnter(event: PointerEvent) {
		if (event.pointerType === 'touch') return;
		hovering = true;
		setPointerDirection(event);
		if (speedFactor > 0) startCycle();
	}

	function setPointerDirection(event: PointerEvent) {
		const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const offset = (event.clientX - (bounds.left + bounds.width / 2)) / (bounds.width * 0.4);
		travelDirection = offset < 0 ? 1 : -1;
		speedFactor = Math.min(1, Math.max(0, (Math.abs(offset) - 0.1) / 0.9)) ** 1.25;
	}

	function onPointerMove(event: PointerEvent) {
		if (!hovering || event.pointerType === 'touch') return;
		setPointerDirection(event);
		if (reduceMotion?.matches) return;
		if (speedFactor === 0) stopCycle(true);
		else if (!rolling || settling) startCycle();
	}

	function onPointerLeave() {
		hovering = false;
		if (!keyboardFocused) stopCycle();
	}

	function onFocus(event: FocusEvent) {
		keyboardFocused = (event.currentTarget as HTMLElement).matches(':focus-visible');
		if (keyboardFocused && !hovering) {
			speedFactor = 1;
			travelDirection = 1;
			startCycle();
		}
	}

	function onBlur() {
		keyboardFocused = false;
		if (!hovering) stopCycle();
	}

	function shuffle() {
		if (rolling) return;
		speedFactor = 1;
		startCycle();
		stopCycle();
	}

	onMount(() => {
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		function onVisibility() {
			hidden = document.hidden;
			if (hidden) {
				hovering = false;
				keyboardFocused = false;
				if (rolling) finish();
			}
		}
		function onMotionChange() {
			if (reduceMotion?.matches && rolling) finish();
		}
		document.addEventListener('visibilitychange', onVisibility);
		reduceMotion.addEventListener('change', onMotionChange);
		return () => {
			cancelAnimationFrame(frame);
			document.removeEventListener('visibilitychange', onVisibility);
			reduceMotion?.removeEventListener('change', onMotionChange);
		};
	});
</script>

<button
	class="character"
	type="button"
	onclick={shuffle}
	onpointerenter={onPointerEnter}
	onpointermove={onPointerMove}
	onpointerleave={onPointerLeave}
	onfocus={onFocus}
	onblur={onBlur}
	aria-label="Cycle pixel bodies"
	data-body={bodies[settled].id}
	data-rolling={rolling}
	data-page-hidden={hidden}
>
	<svg
		class="character-art"
		viewBox={`0 0 ${BODY_WIDTH} ${bodyY + BODY_HEIGHT}`}
		aria-hidden="true"
		shape-rendering="crispEdges"
	>
		<defs>
			<clipPath id={clipId}>
				<rect x="-28" y={bodyY} width={BODY_WIDTH + 56} height={BODY_HEIGHT} />
			</clipPath>
		</defs>
		<g clip-path={`url(#${clipId})`}>
			{#each orbit as item (item.body.id)}
				<g
					transform={`translate(${item.x} ${bodyY})`}
					opacity={item.opacity}
					data-depth={item.depth}
				>
					{#each item.body.pixels as pixel (`${pixel.x},${pixel.y}`)}
						<rect x={pixel.x} y={pixel.y} width="1" height="1" fill={pixel.color} />
					{/each}
				</g>
			{/each}
		</g>
		<g transform="translate(8 1)"><PixelHead /></g>
	</svg>
</button>
<span class="character-status" role="status"
	>{rolling ? '' : `Current body: ${bodies[settled].label}.`}</span
>

<style>
	.character {
		display: block;
		width: 156px;
		padding: 0 12px;
		margin: 0 auto;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.character-art {
		display: block;
		overflow: visible;
		pointer-events: none;
		width: 132px;
		height: 162px;
	}

	.character-status {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
