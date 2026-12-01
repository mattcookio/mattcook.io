import { expect, test, type Page } from '@playwright/test';

type Cell = [x: number, y: number];

async function openGame(page: Page, route: Cell[]) {
	// The second cell is the first apple. Choose later apples from the same
	// free-cell list as the game, so real keyboard play follows a known route.
	const rolls = route.slice(2).map(([x, y], index) => {
		const occupied = new Set(route.slice(0, index + 2).map(([x, y]) => y * 10 + x));
		const free = Array.from({ length: 80 }, (_, cell) => cell).filter(
			(cell) => !occupied.has(cell)
		);
		return (free.indexOf(y * 10 + x) + 0.5) / free.length;
	});

	await page.goto('/', { waitUntil: 'networkidle' });
	await page.evaluate((rolls) => {
		const random = Math.random;
		Math.random = () => rolls.shift() ?? random();
	}, rolls);
	await page.clock.install();
	await page.clock.pauseAt(new Date(Date.now() + 1000));
}

test('the arrow keys turn the intro into a snake that can eat every word in order', async ({
	page
}) => {
	const route: Cell[] = [
		[5, 4],
		[6, 4],
		[7, 4],
		[8, 4],
		[9, 4],
		[9, 5],
		[9, 6],
		[9, 7],
		...Array.from({ length: 9 }, (_, i): Cell => [8 - i, 7]),
		...Array.from({ length: 7 }, (_, i): Cell => [0, 6 - i]),
		...Array.from({ length: 9 }, (_, i): Cell => [i + 1, 0])
	];
	await openGame(page, route);

	const intro = page.locator('.smalltalk > p');
	const heading = page.getByRole('heading', { level: 1 });
	const copy = `${await heading.innerText()} ${await intro.innerText()}`;
	const words = copy.split(/\s+/);

	await page.keyboard.press('ArrowRight');
	const game = page.getByRole('region', { name: 'Word snake' });
	await expect(game).toBeFocused();
	await expect(heading).toHaveCount(0);
	await expect(intro).toHaveCount(0);
	await expect(game.locator('.head svg')).toHaveCount(1);
	await expect(page.getByRole('link', { name: 'GitHub' })).toBeVisible();

	await page.clock.runFor(250);
	let previousDirection = 'ArrowRight';
	for (const [index, word] of words.entries()) {
		const [x, y] = route[index + 1];
		const [previousX, previousY] = route[index];
		const direction =
			x > previousX
				? 'ArrowRight'
				: x < previousX
					? 'ArrowLeft'
					: y > previousY
						? 'ArrowDown'
						: 'ArrowUp';
		await expect(game.locator('.apple')).toHaveText(word);
		if (direction !== previousDirection) await page.keyboard.press(direction);
		await page.clock.runFor(250);
		previousDirection = direction;
	}

	await expect(game.locator('.segment')).toHaveText(words);
	await expect(game.locator('.apple')).toHaveCount(0);
	await expect(game.getByRole('status')).toHaveText(`All ${words.length} words collected.`);
	await expect(game.getByText(copy, { exact: true })).toBeVisible();

	await page.keyboard.press('Escape');
	await expect(heading).toBeVisible();
	await expect(page.getByRole('button', { name: 'Play word snake' })).toBeFocused();
});

test('the game can pause, collide with its tail, and restart from the first word', async ({
	page
}) => {
	await openGame(page, [
		[5, 4],
		[6, 4],
		[7, 4],
		[7, 5],
		[6, 5],
		[5, 5]
	]);
	await page.keyboard.press('ArrowRight');
	const game = page.getByRole('region', { name: 'Word snake' });
	await game.getByRole('button', { name: 'Pause' }).press('Enter');
	await page.clock.runFor(1000);
	await expect(game.getByRole('status')).toContainText('Paused. 0 /');
	await page.keyboard.press('ArrowRight');
	await page.clock.runFor(750);
	await page.keyboard.press('ArrowDown');
	await page.clock.runFor(250);
	await page.keyboard.press('ArrowLeft');
	await page.clock.runFor(250);
	await page.keyboard.press('ArrowUp');
	await page.clock.runFor(250);
	await expect(game.getByRole('status')).toContainText('You hit your tail. 4 /');

	await game.getByRole('button', { name: 'Play again' }).press('Enter');
	await expect(game.locator('.segment')).toHaveCount(0);
	await expect(game.locator('.apple')).toHaveText('Hey.');
});

test('the portrait and direction buttons work on a touch screen', async ({ browser }) => {
	const page = await browser.newPage({
		viewport: { width: 360, height: 700 },
		hasTouch: true,
		isMobile: true
	});
	try {
		await openGame(page, []);
		await page.getByRole('button', { name: 'Play word snake' }).tap({ force: true });
		await page.getByRole('button', { name: 'Up', exact: true }).tap({ force: true });
		await page.clock.runFor(250);
		await expect(page.locator('.head')).toHaveCSS('grid-row-start', '4');
		await page.getByRole('button', { name: 'Exit', exact: true }).tap({ force: true });
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hey. I’m Matt.');
	} finally {
		await page.close();
	}
});
