<script lang="ts">
	import { tick } from 'svelte';
	import PixelPortrait from './PixelPortrait.svelte';

	const { greeting, bio }: { greeting: string; bio: string } = $props();
	const words = $derived([greeting, bio].join(' ').split(/\s+/));
	const directions = {
		ArrowUp: { x: 0, y: -1 },
		ArrowLeft: { x: -1, y: 0 },
		ArrowDown: { x: 0, y: 1 },
		ArrowRight: { x: 1, y: 0 }
	};
	type Point = { x: number; y: number };
	type Sample = Point & { distance: number };
	type Arrow = keyof typeof directions;
	type Phase = 'intro' | 'playing' | 'paused' | 'won';

	const startingSpeed = 190; // CSS pixels per second.
	const speedPerWord = 5;
	const biteRadius = 27;
	const halfHead = { x: 45, y: 55.5 };
	const wordOffsets = $derived.by(() => {
		let distance = halfHead.y + 4;
		return words.map((word) => {
			const width = word.length * 8;
			const center = distance + width / 2;
			distance += width + 10;
			return center;
		});
	});

	let phase: Phase = $state('intro');
	let head: Point = $state({ x: 0.5, y: 0.5 });
	let apple: Point = $state({ x: 0.5, y: 0.5 });
	let tail: Point[] = $state([]);
	let collected = $state(0);
	let playfield = $state<HTMLElement>();
	let portrait = $state<HTMLButtonElement>();
	let size: Point = $state({ x: 1, y: 1 });
	let direction = directions.ArrowRight;
	let velocity = direction;
	let reducedMotion = false;
	let trail: Sample[] = [];
	let distance = 0;

	function bounds(axis: keyof Point) {
		const min = Math.min(halfHead[axis] / size[axis], 0.5);
		return { min, max: 1 - min };
	}

	function limit(axis: keyof Point, value: number) {
		const { min, max } = bounds(axis);
		return Math.max(min, Math.min(max, value));
	}

	function toPixels(point: Point): Point {
		return { x: point.x * size.x, y: point.y * size.y };
	}

	function gap(a: Point, b: Point) {
		return Math.hypot((a.x - b.x) * size.x, (a.y - b.y) * size.y);
	}

	function place(point: Point) {
		const { x, y } = toPixels(point);
		return `${x}px ${y}px`;
	}

	function findApple() {
		const horizontal = bounds('x');
		const vertical = bounds('y');
		let best = apple;
		let bestClearance = -Infinity;
		for (let i = 0; i < 16; i++) {
			const point = {
				x: horizontal.min + Math.random() * (horizontal.max - horizontal.min),
				y: vertical.min + Math.random() * (vertical.max - vertical.min)
			};
			// Prefer open space, with extra clearance from the portrait.
			const clearance = Math.min(gap(point, head) - 45, ...tail.map((word) => gap(point, word)));
			if (clearance > bestClearance) {
				best = point;
				bestClearance = clearance;
			}
		}
		return best;
	}

	function firstApple() {
		const axis = direction.x ? 'x' : 'y';
		const sign = direction[axis];
		const offset = (sign * 104) / size[axis];
		const forward = limit(axis, head[axis] + offset);
		if (Math.abs(forward - head[axis]) * size[axis] > biteRadius + 14) {
			return { ...head, [axis]: forward };
		}

		// At a nearby edge, put the first apple in the path of the turn back.
		return { ...head, [axis]: limit(axis, head[axis] - offset) };
	}

	async function start(arrow: Arrow = 'ArrowRight') {
		if (!playfield || !portrait) return;
		const area = playfield.getBoundingClientRect();
		const face = portrait.getBoundingClientRect();
		size = { x: area.width, y: area.height };
		head = {
			x: (face.left + face.width / 2 - area.left) / size.x,
			y: (face.top + face.height / 2 - area.top) / size.y
		};
		distance = 0;
		trail = [{ ...head, distance }];
		tail = [];
		collected = 0;
		direction = directions[arrow];
		velocity = direction;
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		apple = firstApple();
		phase = 'playing';
		await tick();
		playfield?.focus({ preventScroll: true });
	}

	async function exit() {
		phase = 'intro';
		await tick();
		portrait?.focus({ preventScroll: true });
	}

	function steer(arrow: Arrow) {
		if (phase === 'intro') {
			void start(arrow);
			return;
		}
		if (phase === 'won') return;
		direction = directions[arrow];
		if (phase === 'paused') phase = 'playing';
	}

	function followTrail() {
		let index = trail.length - 1;
		tail = wordOffsets.slice(0, collected).map((offset) => {
			const target = distance - offset;
			while (index > 0 && trail[index - 1].distance > target) index--;
			if (index === 0) return trail[0];

			const before = trail[index - 1];
			const after = trail[index];
			const progress = (target - before.distance) / (after.distance - before.distance);
			return {
				x: before.x + (after.x - before.x) * progress,
				y: before.y + (after.y - before.y) * progress
			};
		});
	}

	function move(seconds: number) {
		const blend = reducedMotion ? 1 : 1 - Math.exp(-seconds / 0.055);
		const speed = startingSpeed + collected * speedPerWord;
		const travel = seconds * speed * (reducedMotion ? 0.7 : 1);
		velocity = {
			x: velocity.x + (direction.x - velocity.x) * blend,
			y: velocity.y + (direction.y - velocity.y) * blend
		};
		const next = { ...head };
		for (const axis of ['x', 'y'] as const) {
			const target = head[axis] + (velocity[axis] * travel) / size[axis];
			next[axis] = limit(axis, target);
			if (next[axis] !== target) {
				if (direction[axis] === Math.sign(velocity[axis])) {
					direction = { ...direction, [axis]: -direction[axis] };
				}
				velocity[axis] = direction[axis];
			}
		}
		const moved = gap(next, head);
		if (moved) {
			head = next;
			distance += moved;
			trail.push({ ...head, distance });
			const oldest = distance - wordOffsets.at(-1)!;
			while (trail.length > 2 && trail[1].distance <= oldest) trail.shift();
		}

		if (gap(head, apple) <= biteRadius) {
			collected++;
			if (collected === words.length) phase = 'won';
			else apple = findApple();
		}
		followTrail();
	}

	function pause() {
		if (phase === 'playing') phase = 'paused';
	}

	function handleKeydown(event: KeyboardEvent) {
		if (
			event.defaultPrevented ||
			event.repeat ||
			event.isComposing ||
			event.ctrlKey ||
			event.metaKey ||
			event.altKey ||
			event.shiftKey ||
			(event.target instanceof Element &&
				event.target.closest('input, textarea, select, [contenteditable], [role="textbox"]'))
		)
			return;

		if (Object.hasOwn(directions, event.key) && phase !== 'won') {
			event.preventDefault();
			steer(event.key as Arrow);
		} else if (event.key === 'Escape' && phase !== 'intro') {
			event.preventDefault();
			void exit();
		}
	}

	$effect(() => {
		const element = playfield;
		if (!element) return;
		const observer = new ResizeObserver(([entry]) => {
			size = { x: entry.contentRect.width, y: entry.contentRect.height };
			if (phase !== 'intro') {
				apple = { x: limit('x', apple.x), y: limit('y', apple.y) };
			}
		});
		observer.observe(element);
		return () => observer.disconnect();
	});

	$effect(() => {
		if (phase !== 'playing') return;
		let previous: number | undefined;
		let frame = requestAnimationFrame(animate);
		function animate(now: number) {
			if (phase !== 'playing') return;
			if (previous !== undefined) move(Math.min(now - previous, 40) / 1000);
			previous = now;
			if (phase === 'playing') frame = requestAnimationFrame(animate);
		}
		return () => cancelAnimationFrame(frame);
	});
</script>

<svelte:window onkeydown={handleKeydown} onblur={pause} />
<svelte:document onvisibilitychange={() => document.hidden && pause()} />

<div class="intro">
	<div class:concealed={phase !== 'intro'} inert={phase !== 'intro'}>
		<div class="face">
			<button
				bind:this={portrait}
				class="portrait-button"
				type="button"
				onclick={() => start()}
				aria-label="Play word snake"
				title="Play word snake (arrow keys)"
			>
				<PixelPortrait />
			</button>
		</div>
		<h1>{greeting}</h1>
		<p>{bio}</p>
	</div>

	<section
		class="playfield"
		aria-label="Word snake"
		aria-describedby="snake-status"
		tabindex="-1"
		bind:this={playfield}
		inert={phase === 'intro'}
	>
		{#if phase !== 'intro'}
			<div class="head" style:translate={place(head)} aria-hidden="true"><PixelPortrait /></div>
			{#each tail as point, index (index)}
				<span class="segment" style:translate={place(point)} aria-hidden="true">
					{words[index]}
				</span>
			{/each}
			{#if phase !== 'won'}
				<div class="apple" style:translate={place(apple)} aria-hidden="true">
					<span class="fruit"></span>
					{words[collected]}
				</div>
			{/if}
		{/if}
	</section>
</div>

{#if phase !== 'intro'}
	<div class="game-controls">
		<div class="game-bar">
			<p id="snake-status" role="status">
				{#if phase === 'won'}
					All {words.length} words collected.
				{:else}
					{phase === 'paused' ? 'Paused. ' : ''}{collected} / {words.length} words<span
						class="sr-only">. Next word: {words[collected]}</span
					>
				{/if}
			</p>
			<button
				type="button"
				onclick={() => {
					if (phase === 'playing') pause();
					else if (phase === 'paused') phase = 'playing';
					else void start();
				}}
			>
				{phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'}
			</button>
			<button type="button" onclick={exit} aria-keyshortcuts="Escape">Back to intro</button>
		</div>

		{#if phase !== 'won'}
			<div class="touch-controls" role="group" aria-label="Steer">
				<button type="button" aria-label="Left" onclick={() => steer('ArrowLeft')}>←</button>
				<button type="button" aria-label="Up" onclick={() => steer('ArrowUp')}>↑</button>
				<button type="button" aria-label="Down" onclick={() => steer('ArrowDown')}>↓</button>
				<button type="button" aria-label="Right" onclick={() => steer('ArrowRight')}>→</button>
			</div>
		{/if}
	</div>
{/if}

<style>
	.intro {
		position: relative;
	}

	.concealed {
		visibility: hidden;
	}

	button {
		cursor: pointer;
	}

	.portrait-button {
		display: block;
		width: 90px;
		height: 111px;
		margin-inline: auto;
		padding: 0;
		touch-action: manipulation;
	}

	.playfield {
		position: absolute;
		inset: max(-9svh, -90px) 0 0;
		pointer-events: none;
		user-select: none;
	}

	.playfield:focus {
		outline: none;
	}

	.head,
	.segment,
	.apple {
		position: absolute;
		inset: 0 auto auto 0;
		transform: translate(-50%, -50%);
	}

	.head {
		z-index: 2;
		width: 90px;
		height: 111px;
	}

	.segment,
	.apple {
		font-size: 14px;
		line-height: 1.2;
		white-space: nowrap;
		text-shadow:
			0 1px 3px #101010,
			0 0 4px #101010;
	}

	.segment {
		color: #d4bba6;
	}

	.apple {
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 5px;
		color: #ffc1a8;
		font-weight: 600;
	}

	.fruit {
		width: 11px;
		height: 12px;
		background: #fa7952;
		clip-path: polygon(
			50% 0%,
			72% 0%,
			72% 14%,
			56% 14%,
			56% 30%,
			85% 23%,
			85% 35%,
			100% 35%,
			100% 69%,
			88% 69%,
			88% 86%,
			75% 86%,
			75% 100%,
			25% 100%,
			25% 86%,
			12% 86%,
			12% 69%,
			0% 69%,
			0% 35%,
			15% 35%,
			15% 23%,
			45% 30%,
			45% 14%,
			50% 14%
		);
	}

	.game-controls {
		position: absolute;
		top: 100%;
		inset-inline: 0;
		margin-top: 6px;
	}

	.game-bar {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 16px;
		font-size: 12px;
	}

	.game-bar p {
		font-size: inherit;
		font-variant-numeric: tabular-nums;
	}

	.game-bar button {
		min-height: 32px;
	}

	.game-bar button:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}

	.touch-controls {
		display: none;
	}

	@media (pointer: coarse) {
		.touch-controls {
			display: flex;
			justify-content: center;
			gap: 8px;
			margin-top: 8px;
		}

		.touch-controls button {
			width: 44px;
			height: 44px;
			border: 1px solid #403a34;
			touch-action: manipulation;
		}
	}
</style>
