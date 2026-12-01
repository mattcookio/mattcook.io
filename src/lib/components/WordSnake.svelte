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
	type Arrow = keyof typeof directions;
	type Phase = 'intro' | 'playing' | 'paused' | 'crashed' | 'won';

	const columns = 10;
	const rows = 8;
	const cells = Array.from({ length: columns * rows }, (_, index) => ({
		x: index % columns,
		y: Math.floor(index / columns)
	}));
	const origin = { x: 4, y: 4 };
	let phase: Phase = $state('intro');
	let snake: Point[] = $state([origin]);
	let apple = $state(origin);
	let direction = directions.ArrowRight;
	let nextTurn: Point | undefined;
	let board = $state<HTMLElement>();
	let portrait = $state<HTMLButtonElement>();
	const collected = $derived(snake.length - 1);

	function sameCell(a: Point, b: Point) {
		return a.x === b.x && a.y === b.y;
	}

	function cellStyle({ x, y }: Point) {
		return `grid-area: ${y + 1} / ${x + 1}`;
	}

	function wordStyle(word: string) {
		return `--word-size: ${Math.min(33, 145 / word.length)}cqi`;
	}

	async function start(arrow: Arrow = 'ArrowRight') {
		direction = directions[arrow];
		nextTurn = undefined;
		snake = [origin];
		apple = { x: origin.x + direction.x * 2, y: origin.y + direction.y * 2 };
		phase = 'playing';
		await tick();
		board?.focus();
	}

	async function exit() {
		phase = 'intro';
		await tick();
		portrait?.focus();
	}

	function steer(arrow: Arrow) {
		if (phase === 'intro') {
			void start(arrow);
			return;
		}

		if (phase === 'crashed' || phase === 'won') return;

		const turn = directions[arrow];
		if (!nextTurn && (snake.length === 1 || turn.x * direction.x + turn.y * direction.y === 0)) {
			nextTurn = turn;
		}
		if (phase === 'paused') phase = 'playing';
	}

	function move() {
		direction = nextTurn ?? direction;
		nextTurn = undefined;
		const head = snake[0];
		const next = {
			x: (head.x + direction.x + columns) % columns,
			y: (head.y + direction.y + rows) % rows
		};
		const eating = sameCell(next, apple);
		// The tail vacates its cell on this tick unless the snake grows.
		const following = eating ? snake : snake.slice(0, -1);
		if (following.some((cell) => sameCell(cell, next))) {
			phase = 'crashed';
			return;
		}

		snake = [next, ...following];
		if (!eating) return;
		if (collected === words.length) {
			phase = 'won';
			return;
		}

		const free = cells.filter((cell) => !snake.some((segment) => sameCell(cell, segment)));
		apple = free[Math.floor(Math.random() * free.length)];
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

		if (Object.hasOwn(directions, event.key)) {
			event.preventDefault();
			steer(event.key as Arrow);
		} else if (event.key === 'Escape' && phase !== 'intro') {
			event.preventDefault();
			void exit();
		}
	}

	$effect(() => {
		if (phase !== 'playing') return;
		const timer = window.setInterval(move, 250);
		return () => window.clearInterval(timer);
	});
</script>

<svelte:window onkeydown={handleKeydown} onblur={pause} />
<svelte:document onvisibilitychange={() => document.hidden && pause()} />

{#if phase === 'intro'}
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
{:else}
	<section class="game" aria-label="Word snake" tabindex="-1" bind:this={board}>
		<div class="board" style:--columns={columns} style:--rows={rows} aria-hidden="true">
			{#each snake as cell, index (`${cell.x},${cell.y}`)}
				{#if index === 0}
					<div class="head" style={cellStyle(cell)}><PixelPortrait /></div>
				{:else}
					<div class="segment" style={cellStyle(cell)}>
						<span style={wordStyle(words[index - 1])}>{words[index - 1]}</span>
					</div>
				{/if}
			{/each}
			{#if phase !== 'won'}
				<div class="apple" style={cellStyle(apple)}>
					<span class="fruit"></span>
					<span style={wordStyle(words[collected])}>{words[collected]}</span>
				</div>
			{/if}
		</div>

		<div class="game-bar">
			<p role="status">
				{#if phase === 'won'}
					All {words.length} words collected.
				{:else if phase === 'crashed'}
					You hit your tail. {collected} / {words.length} words.
				{:else if phase === 'paused'}
					Paused. {collected} / {words.length} words.
				{:else}
					{collected} / {words.length} words<span class="sr-only"
						>. Next word: {words[collected]}</span
					>
				{/if}
			</p>

			<div class="game-actions">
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
				<button type="button" onclick={exit} aria-keyshortcuts="Escape">Exit</button>
			</div>
		</div>

		{#if phase === 'won'}
			<p class="reassembled">{words.join(' ')}</p>
		{:else if phase === 'playing' || phase === 'paused'}
			<p class="keyboard-hint">Arrow keys to steer · Esc to exit</p>
			<div class="touch-controls" role="group" aria-label="Steer">
				<button class="up" type="button" aria-label="Up" onclick={() => steer('ArrowUp')}>↑</button>
				<button type="button" aria-label="Left" onclick={() => steer('ArrowLeft')}>←</button>
				<button type="button" aria-label="Down" onclick={() => steer('ArrowDown')}>↓</button>
				<button type="button" aria-label="Right" onclick={() => steer('ArrowRight')}>→</button>
			</div>
		{/if}
	</section>
{/if}

<style>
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

	.game {
		max-width: 520px;
		margin-inline: auto;
	}

	.game:focus {
		outline: none;
	}

	.board {
		--grid-line: #292721;
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
		aspect-ratio: var(--columns) / var(--rows);
		background-color: #171613;
		background-image:
			linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
			linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
		background-size: calc(100% / var(--columns)) calc(100% / var(--rows));
		outline: 1px solid var(--grid-line);
		outline-offset: -1px;
		user-select: none;
	}

	.head {
		z-index: 1;
		padding: 5%;
	}

	.segment,
	.apple {
		container-type: inline-size;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		place-items: center;
		align-content: center;
		font-weight: 600;
		line-height: 1;
		text-align: center;
	}

	.segment {
		margin: 1px 0 0 1px;
		background: #dfab7d;
		color: #271a12;
	}

	.segment span,
	.apple span:not(.fruit) {
		max-width: 100%;
		padding-inline: 1px;
		overflow-wrap: anywhere;
		font-size: max(8px, var(--word-size));
	}

	.apple {
		gap: 2px;
		color: #ffc1a8;
	}

	.apple .fruit {
		width: 46%;
		aspect-ratio: 1;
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

	.game-bar,
	.game-actions {
		display: flex;
		align-items: center;
		gap: 16px;
	}

	.game-bar {
		justify-content: space-between;
		margin-top: 8px;
		text-align: left;
	}

	.game-bar p,
	.game-actions,
	.keyboard-hint {
		font-size: 12px;
	}

	.game-bar p {
		font-variant-numeric: tabular-nums;
	}

	.game-actions button {
		min-height: 32px;
		white-space: nowrap;
	}

	.game-actions button:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}

	.keyboard-hint,
	.reassembled {
		margin-top: 10px;
	}

	.touch-controls {
		display: none;
	}

	@media (max-width: 420px) {
		.apple {
			gap: 1px;
		}

		.apple .fruit {
			width: 36%;
		}
	}

	@media (pointer: coarse) {
		.keyboard-hint {
			display: none;
		}

		.touch-controls {
			display: grid;
			grid-template-columns: repeat(3, 44px);
			justify-content: center;
			gap: 4px;
			margin-top: 10px;
		}

		.touch-controls button {
			height: 44px;
			border: 1px solid #464039;
			touch-action: manipulation;
		}

		.touch-controls button:not(.up) {
			grid-row: 2;
		}

		.touch-controls .up {
			grid-area: 1 / 2;
		}
	}
</style>
