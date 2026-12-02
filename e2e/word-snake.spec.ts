import { expect, test, type Locator, type Page } from '@playwright/test';

async function openGame(page: Page) {
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.clock.install();
	await page.clock.pauseAt(new Date(Date.now() + 1000));
}

async function center(locator: Locator) {
	const rect = await locator.boundingBox();
	if (!rect) throw new Error('Expected a visible game piece');
	return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

async function eatApple(page: Page, word: string, collected: number) {
	const apple = page.locator('.apple');
	const head = page.locator('.head');
	const segments = page.locator('.segment');
	await expect(apple).toHaveText(word);

	// Steer toward the rendered apple with real key events and animation frames.
	// There is no scripted route or dependency on where apples spawn.
	for (let attempt = 0; attempt < 16; attempt++) {
		if ((await segments.count()) > collected) return;
		const target = await center(apple);
		const current = await center(head);
		const x = target.x - current.x;
		const y = target.y - current.y;
		const horizontal = Math.abs(x) >= Math.abs(y);
		const delta = horizontal ? x : y;
		await page.keyboard.press(
			horizontal ? (x < 0 ? 'ArrowLeft' : 'ArrowRight') : y < 0 ? 'ArrowUp' : 'ArrowDown'
		);
		const pace = 190 + collected * 5;
		await page.clock.runFor(Math.min(550, Math.max(45, ((Math.abs(delta) - 8) / pace) * 1000)));
	}
	await expect(segments).toHaveCount(collected + 1);
}

test('the portrait glides from its real homepage position and eats all the words in order', async ({
	page
}) => {
	test.slow();
	await openGame(page);
	// Keep spawn randomness repeatable while steering from rendered positions.
	await page.evaluate(() => {
		let seed = 125;
		Math.random = () => {
			seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
			return seed / 2 ** 32;
		};
	});
	const heading = page.getByRole('heading', { level: 1 });
	const intro = page.locator('.intro p');
	const portrait = page.getByRole('button', { name: 'Play word snake' });
	const copy = `${await heading.innerText()} ${await intro.innerText()}`;
	const words = copy.split(/\s+/);
	const originalHead = await center(portrait);
	const links = page.getByRole('navigation', { name: 'Contact links' });
	const originalLinks = await links.boundingBox();

	await page.keyboard.press('ArrowRight');
	const game = page.getByRole('region', { name: 'Word snake' });
	const head = game.locator('.head');
	await expect(game).toBeFocused();
	await expect(page.locator('.intro h1')).toBeHidden();
	await expect(intro).toBeHidden();
	expect(await center(head)).toEqual(originalHead);
	expect(await links.boundingBox()).toEqual(originalLinks);
	await expect(game).toHaveCSS('background-image', 'none');

	await page.clock.runFor(64);
	const moved = await center(head);
	expect(moved.x).toBeGreaterThan(originalHead.x + 8);
	expect(moved.x).toBeLessThan(originalHead.x + 14);
	expect(moved.y).toBeCloseTo(originalHead.y, 1);

	for (const [index, word] of words.entries()) await eatApple(page, word, index);

	await expect(game.locator('.segment')).toHaveText(words);
	await expect(game.locator('.apple')).toHaveCount(0);
	await expect(page.getByRole('status')).toHaveText(`All ${words.length} words collected.`);
	expect(await links.boundingBox()).toEqual(originalLinks);

	await page.keyboard.press('Escape');
	await expect(heading).toBeVisible();
	await expect(portrait).toBeFocused();
});

test('pausing freezes the portrait and reversing through collected words keeps it moving', async ({
	page
}) => {
	await openGame(page);
	await page.keyboard.press('ArrowRight');
	const head = page.locator('.head');

	await page.getByRole('button', { name: 'Pause' }).press('Enter');
	const paused = await center(head);
	await page.clock.runFor(1000);
	expect(await center(head)).toEqual(paused);
	await expect(page.getByRole('status')).toContainText('Paused. 0 /');

	await page.keyboard.press('ArrowRight');
	await page.clock.runFor(550);
	await expect(page.locator('.segment')).toHaveText(['Hey.']);
	const outward = await center(head);
	await page.keyboard.press('ArrowLeft');
	await page.clock.runFor(650);
	expect((await center(head)).x).toBeLessThan(outward.x - 70);
	await expect(page.locator('.segment').first()).toHaveText('Hey.');
	await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
});

test('touch controls steer in the homepage layout and restore it on exit', async ({ browser }) => {
	const page = await browser.newPage({
		viewport: { width: 360, height: 700 },
		hasTouch: true,
		isMobile: true
	});
	try {
		await openGame(page);
		const links = page.getByRole('navigation', { name: 'Contact links' });
		const originalLinks = await links.boundingBox();
		await page.getByRole('button', { name: 'Play word snake' }).tap({ force: true });
		const head = page.locator('.head');
		const start = await center(head);
		await page.getByRole('button', { name: 'Up', exact: true }).tap({ force: true });
		await page.clock.runFor(200);
		expect((await center(head)).y).toBeLessThan(start.y - 15);
		expect(await links.boundingBox()).toEqual(originalLinks);
		await page.getByRole('button', { name: 'Back to intro' }).tap({ force: true });
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hey. I’m Matt.');
	} finally {
		await page.close();
	}
});
