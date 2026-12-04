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
	type Phase = 'intro' | 'playing' | 'paused' | 'won' | 'crashed';
	type Segment = Point & { angle: number };

	const startingSpeed = 190; // CSS pixels per second at the reference size.
	const referenceSpan = 1280;
	const maxStepDistance = 10;
	const speedPerWord = 5;
	const biteRadius = 17;
	const biteDuration = 0.18;
	const mouthAnchor = { x: 0.42, y: 30 / 37 };
	const halfHead = { x: 45, y: 55.5 };
	const appleInsets = { x: [60, 60], y: [40, 40] } as const;
	const wordHalfHeight = 8;
	let wordWidths: number[] = [];
	let wordOffsets: number[] = [];

	let phase: Phase = $state('intro');
	let head: Point = $state({ x: 0.5, y: 0.5 });
	let apple: Point = $state({ x: 0.5, y: 0.5 });
	let tail: Segment[] = $state([]);
	let heading = $state(0);
	let biteLean = $state(0);
	const headAngle = $derived(heading + biteLean);
	let crashReason = $state('');
	let impact = $state<{ point: Point; wordIndex: number }>();
	const sparkAngles = [-162, -119, -74, -25, 19, 66, 112, 158];
	let bite = $state<{ start: Point; progress: number; tilt: number }>();
	let collected = $state(0);
	let playfield = $state<HTMLElement>();
	let controls = $state<HTMLDivElement>();
	let portrait = $state<HTMLButtonElement>();
	let size: Point = $state({ x: 1, y: 1 });
	let direction = directions.ArrowRight;
	let velocity = direction;
	let reducedMotion = false;
	let trail: Sample[] = [];
	let distance = 0;
	// Give larger viewports shorter crossing times while retaining phone speed.
	const speedScale = $derived(1 + 1.65 * Math.max(0, Math.max(size.x, size.y) / referenceSpan - 1));
	const mouth = $derived(mouthAtAngle(headAngle));
	const appleScale = $derived(1 - (bite?.progress ?? 0) * 0.72);
	const appleOpacity = $derived(bite ? Math.min(1, (1 - bite.progress) * 4) : 1);
	const mouthOpen = $derived.by(
		() =>
			(phase === 'playing' || phase === 'paused') &&
			(bite !== undefined || gap(mouth, apple) <= biteRadius + 27 * speedScale)
	);

	function rotate({ x, y }: Point, angle: number): Point {
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		return { x: x * cos - y * sin, y: x * sin + y * cos };
	}

	function facing({ x, y }: Point) {
		// The unrotated sprite has its mouth below its center.
		return Math.atan2(-x, y);
	}

	function mouthAtAngle(angle: number): Point {
		const offset = rotate(
			{ x: (mouthAnchor.x * 2 - 1) * halfHead.x, y: (mouthAnchor.y * 2 - 1) * halfHead.y },
			angle
		);
		return { x: head.x + offset.x / size.x, y: head.y + offset.y / size.y };
	}

	function appleInHead() {
		const offset = rotate(
			{ x: (apple.x - head.x) * size.x, y: (apple.y - head.y) * size.y },
			-headAngle
		);
		return `${halfHead.x + offset.x}px ${halfHead.y + offset.y}px`;
	}

	function headExtent() {
		const cos = Math.abs(Math.cos(headAngle));
		const sin = Math.abs(Math.sin(headAngle));
		return { x: halfHead.x * cos + halfHead.y * sin, y: halfHead.x * sin + halfHead.y * cos };
	}

	function bounds(axis: keyof Point, near: number, far = near) {
		return {
			min: Math.min(near / size[axis], 0.5),
			max: 1 - Math.min(far / size[axis], 0.5)
		};
	}

	function limit(axis: keyof Point, value: number, near: number, far = near) {
		const { min, max } = bounds(axis, near, far);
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
		const horizontal = bounds('x', ...appleInsets.x);
		const vertical = bounds('y', ...appleInsets.y);
		let best = apple;
		let bestClearance = -Infinity;
		const toolbar = controls?.getBoundingClientRect();
		for (let i = 0; i < 16; i++) {
			const point = {
				x: horizontal.min + Math.random() * (horizontal.max - horizontal.min),
				y: vertical.min + Math.random() * (vertical.max - vertical.min)
			};
			// Prefer open space, with extra clearance from the portrait.
			let clearance = Math.min(gap(point, head) - 45, ...tail.map((word) => gap(point, word)));
			if (toolbar) {
				const { x, y } = toPixels(point);
				const overlapsToolbar =
					x > toolbar.left - appleInsets.x[0] &&
					x < toolbar.right + appleInsets.x[0] &&
					y > toolbar.top - 10 &&
					y < toolbar.bottom + 10;
				if (overlapsToolbar) clearance -= size.x + size.y;
			}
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
		const offset = (sign * 104 * speedScale) / size[axis];
		const [near, far] = appleInsets[axis];
		const forward = limit(axis, head[axis] + offset, near + 14, far + 14);
		if (Math.abs(forward - head[axis]) * size[axis] > biteRadius + 14) {
			const target = mouthAtAngle(facing(direction));
			return {
				x: limit('x', target.x, ...appleInsets.x),
				y: limit('y', target.y, ...appleInsets.y),
				[axis]: forward
			};
		}

		return findApple();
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
		impact = undefined;
		bite = undefined;
		direction = directions[arrow];
		velocity = direction;
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		heading = reducedMotion ? facing(direction) : 0;
		biteLean = 0;
		const context = document.createElement('canvas').getContext('2d');
		if (context) context.font = `14px ${getComputedStyle(playfield).fontFamily}`;
		let offset = halfHead.y + 14;
		wordWidths = words.map((word) => context?.measureText(word).width ?? word.length * 8);
		wordOffsets = wordWidths.map((width) => {
			const center = offset + width / 2;
			offset += width + 10;
			return center;
		});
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
		if (phase === 'won' || phase === 'crashed') return;
		direction = directions[arrow];
		if (phase === 'paused') phase = 'playing';
	}

	function followTrail() {
		let index = trail.length - 1;
		tail = wordOffsets.slice(0, collected).map((offset) => {
			const target = distance - offset;
			while (index > 0 && trail[index - 1].distance > target) index--;
			const before = trail[Math.max(0, index - 1)];
			const after = trail[Math.max(1, index)] ?? before;
			const progress =
				index === 0 ? 0 : (target - before.distance) / (after.distance - before.distance);
			const dx = (after.x - before.x) * size.x;
			const dy = (after.y - before.y) * size.y;
			// Align with the local tangent and keep the lettering right-side up.
			const angle = Math.atan2(dy, dx);
			const rotation = dx < 0 ? angle - Math.sign(angle || 1) * Math.PI : angle;
			return {
				x: before.x + (after.x - before.x) * progress,
				y: before.y + (after.y - before.y) * progress,
				angle: rotation
			};
		});
	}

	function bodyContact() {
		const headRadius = halfHead.x * 0.88;
		for (const [wordIndex, segment] of tail.entries()) {
			const dx = (head.x - segment.x) * size.x;
			const dy = (head.y - segment.y) * size.y;
			const cos = Math.cos(segment.angle);
			const sin = Math.sin(segment.angle);
			const along = dx * cos + dy * sin;
			const across = -dx * sin + dy * cos;
			// Find the point of the rotated word nearest to the head.
			const halfWidth = wordWidths[wordIndex] / 2;
			const contactX = Math.max(-halfWidth, Math.min(halfWidth, along));
			const contactY = Math.max(-wordHalfHeight, Math.min(wordHalfHeight, across));
			if (Math.hypot(along - contactX, across - contactY) <= headRadius) {
				return {
					wordIndex,
					point: {
						x: segment.x + (contactX * cos - contactY * sin) / size.x,
						y: segment.y + (contactX * sin + contactY * cos) / size.y
					}
				};
			}
		}
	}

	function crash(reason: string) {
		if (bite) {
			apple = bite.start;
			bite = undefined;
		}
		crashReason = reason;
		phase = 'crashed';
	}

	function eat(seconds: number) {
		if (!bite) {
			if (gap(mouth, apple) <= biteRadius) {
				const side = Math.sign(biteLean || 1);
				bite = { start: apple, progress: 0, tilt: side * Math.max(0.14, Math.abs(biteLean)) };
			}
			return;
		}

		const duration = Math.max(0.09, biteDuration / Math.sqrt(speedScale));
		bite.progress = Math.min(1, bite.progress + seconds / duration);
		const progress = bite.progress ** 2;
		apple = {
			x: bite.start.x + (mouth.x - bite.start.x) * progress,
			y: bite.start.y + (mouth.y - bite.start.y) * progress
		};
		if (progress < 1) return;

		bite = undefined;
		collected++;
		followTrail();
		if (collected === words.length) phase = 'won';
		else apple = findApple();
	}

	function advance(seconds: number) {
		const pace = (startingSpeed + collected * speedPerWord) * speedScale;
		const speed = pace * (reducedMotion ? 0.7 : 1);
		// Check small enough steps that a slow frame cannot skip past a word.
		const steps = Math.max(1, Math.ceil((seconds * speed) / maxStepDistance));
		for (let step = 0; step < steps && phase === 'playing'; step++) {
			move(seconds / steps, speed);
		}
	}

	function move(seconds: number, speed: number) {
		const blend = reducedMotion ? 1 : 1 - Math.exp((-seconds * speedScale) / 0.055);
		const travel = seconds * speed;
		velocity = {
			x: velocity.x + (direction.x - velocity.x) * blend,
			y: velocity.y + (direction.y - velocity.y) * blend
		};
		const desiredHeading = facing(velocity);
		const turn = desiredHeading - heading;
		const shortestTurn = Math.atan2(Math.sin(turn), Math.cos(turn));
		if (reducedMotion || Math.abs(shortestTurn) < 0.001) {
			heading = desiredHeading;
		} else {
			heading += shortestTurn * (1 - Math.exp((-seconds * speedScale) / 0.035));
		}

		if (!reducedMotion) {
			const appleOffset = rotate(
				{ x: (apple.x - head.x) * size.x, y: (apple.y - head.y) * size.y },
				-heading
			);
			const lean = -0.3 * Math.max(-1, Math.min(1, appleOffset.x / 60));
			const tilt = bite
				? bite.tilt * (1 + 0.24 * Math.sin(bite.progress * Math.PI))
				: mouthOpen
					? lean
					: 0;
			biteLean += (tilt - biteLean) * (1 - Math.exp(-seconds / 0.046));
			if (Math.abs(biteLean) < 0.001) biteLean = 0;
		}
		const extent = headExtent();
		const next = { ...head };
		let hitsWall = false;
		for (const axis of ['x', 'y'] as const) {
			const target = head[axis] + (velocity[axis] * travel) / size[axis];
			next[axis] = limit(axis, target, extent[axis]);
			hitsWall ||= next[axis] !== target;
		}
		const moved = gap(next, head);
		if (moved) {
			head = next;
			distance += moved;
			trail.push({ ...head, distance });
			const oldest = distance - wordOffsets.at(-1)!;
			while (trail.length > 2 && trail[1].distance <= oldest) trail.shift();
		}

		followTrail();
		if (hitsWall) {
			crash('You hit the wall.');
			return;
		}
		const contact = bodyContact();
		if (contact) {
			impact = contact;
			crash('You hit your own body.');
			return;
		}
		eat(seconds);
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

		if (Object.hasOwn(directions, event.key) && phase !== 'won' && phase !== 'crashed') {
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
				apple = {
					x: limit('x', apple.x, ...appleInsets.x),
					y: limit('y', apple.y, ...appleInsets.y)
				};
				head = {
					x: limit('x', head.x, headExtent().x),
					y: limit('y', head.y, headExtent().y)
				};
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
			if (previous !== undefined) advance(Math.min(now - previous, 40) / 1000);
			previous = now;
			if (phase === 'playing') frame = requestAnimationFrame(animate);
		}
		return () => cancelAnimationFrame(frame);
	});
</script>

<svelte:window onkeydown={handleKeydown} onblur={pause} />
<svelte:document onvisibilitychange={() => document.hidden && pause()} />

{#snippet appleLabel()}
	<span class="fruit"></span>
	{words[collected]}
{/snippet}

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
				<PixelPortrait blinkEnabled={phase === 'intro'} />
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
			<div
				class="head"
				style:translate={place(head)}
				style:transform={`translate(-50%, -50%) rotate(${headAngle}rad)`}
				aria-hidden="true"
			>
				<PixelPortrait {mouthOpen} blinkEnabled={phase === 'playing'} />
				{#if bite}
					<div class="mouth-window">
						<div
							class="apple-visual"
							style:translate={appleInHead()}
							style:transform={`translate(-50%, -50%) rotate(${-headAngle}rad) scale(${appleScale})`}
							style:opacity={appleOpacity}
						>
							{@render appleLabel()}
						</div>
					</div>
				{/if}
				<span
					class="mouth-anchor"
					style:left={`${mouthAnchor.x * 100}%`}
					style:top={`${mouthAnchor.y * 100}%`}
				></span>
			</div>
			{#each tail as point, index (index)}
				<span
					class="segment"
					class:hit={impact?.wordIndex === index}
					style:translate={place(point)}
					style:transform={`translate(-50%, -50%) rotate(${point.angle}rad)`}
					aria-hidden="true"
				>
					{words[index]}
				</span>
			{/each}
			{#if impact}
				<div class="crash-burst" style:translate={place(impact.point)} aria-hidden="true">
					{#each sparkAngles as angle (angle)}
						<span style:--angle={`${angle}deg`}></span>
					{/each}
				</div>
			{/if}
			{#if phase !== 'won'}
				<div
					class="apple"
					class:swallowing={bite !== undefined}
					style:translate={place(apple)}
					style:transform={`translate(-50%, -50%) scale(${appleScale})`}
					style:opacity={appleOpacity}
					aria-hidden="true"
				>
					{@render appleLabel()}
				</div>
			{/if}
		{/if}
	</section>
</div>

{#if phase !== 'intro'}
	<div class="game-controls" bind:this={controls}>
		<div class="game-bar">
			<p id="snake-status" role="status">
				{#if phase === 'won'}
					All {words.length} words collected.
				{:else if phase === 'crashed'}
					{crashReason} {collected} / {words.length} words.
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

		{#if phase === 'playing' || phase === 'paused'}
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
		position: fixed;
		inset: 0;
		z-index: 1;
		overflow: clip;
		pointer-events: none;
		user-select: none;
	}

	.playfield:focus {
		outline: none;
	}

	.head,
	.segment,
	.apple,
	.apple-visual {
		position: absolute;
		inset: 0 auto auto 0;
		transform: translate(-50%, -50%);
	}

	.head {
		z-index: 2;
		width: 90px;
		height: 111px;
	}

	.mouth-anchor {
		position: absolute;
		width: 1px;
		height: 1px;
		transform: translate(-50%, -50%);
	}

	.segment,
	.apple,
	.apple-visual {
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

	.segment.hit {
		color: #ffc0a8;
	}

	.crash-burst {
		position: absolute;
		inset: 0 auto auto 0;
		z-index: 4;
	}

	.crash-burst span {
		position: absolute;
		width: 4px;
		height: 4px;
		background: #ffc0a8;
		animation: scatter 360ms cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.crash-burst span:nth-child(even) {
		background: #fa7952;
		animation-duration: 280ms;
	}

	@keyframes scatter {
		from {
			transform: rotate(var(--angle)) translateX(3px);
			opacity: 1;
		}

		to {
			transform: rotate(var(--angle)) translateX(34px) scale(0.3);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.crash-burst {
			display: none;
		}
	}

	.apple {
		z-index: 1;
	}

	.apple,
	.apple-visual {
		display: flex;
		align-items: center;
		gap: 5px;
		color: #ffc1a8;
		font-weight: 600;
	}

	.mouth-window {
		position: absolute;
		inset: 0;
		/* The opening follows the 3px pixels of the bite sprite. */
		clip-path: polygon(
			24px 84px,
			51px 84px,
			51px 90px,
			48px 90px,
			48px 93px,
			45px 93px,
			45px 96px,
			30px 96px,
			30px 93px,
			27px 93px,
			27px 90px,
			24px 90px
		);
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
		position: fixed;
		z-index: 2;
		inset-inline: 0;
		bottom: max(12px, env(safe-area-inset-bottom));
		width: max-content;
		max-width: calc(100% - 24px);
		margin-inline: auto;
		pointer-events: none;
	}

	.game-bar {
		display: flex;
		align-items: center;
		justify-content: center;
		column-gap: 16px;
		flex-wrap: wrap;
		font-size: 12px;
		text-shadow:
			0 1px 4px #101010,
			0 1px 4px #101010;
	}

	.game-bar p {
		font-size: inherit;
		font-variant-numeric: tabular-nums;
	}

	.game-bar button {
		min-height: 32px;
		pointer-events: auto;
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
			background: #101010;
			pointer-events: auto;
			touch-action: manipulation;
		}
	}
</style>
