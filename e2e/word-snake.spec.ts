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
		expect(await page.getByRole('status').innerText()).not.toMatch(/You hit/);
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
	const heading = page.getByRole('heading', { level: 1 });
	const intro = page.locator('.intro p');
	const portrait = page.getByRole('button', { name: 'Play word snake' });
	const copy = `${await heading.innerText()} ${await intro.innerText()}`;
	const words = copy.split(/\s+/);
	const originalHead = await center(portrait);
	const links = page.getByRole('navigation', { name: 'Contact links' });
	const originalLinks = await links.boundingBox();

	// Give the apples a wide loop around the viewport so the full run can
	// exercise every word without needing to steer through the existing body.
	const viewport = page.viewportSize()!;
	const course = [
		...[850, 960, 1070, 1180].map((x) => [x, originalHead.y]),
		...[360, 490, 620].map((y) => [1180, y]),
		...[1050, 920, 790, 660, 530, 400, 270, 140].map((x) => [x, 620]),
		...[500, 380, 260, 140].map((y) => [140, y]),
		...[275, 410, 545].map((x) => [x, 140])
	];
	await page.evaluate(
		({ course, viewport }) => {
			const random = Math.random;
			const draws = course.flatMap(([x, y]) =>
				Array.from({ length: 16 }, () => [
					(x - 54) / (viewport.width - 108),
					(y - 26) / (viewport.height - 52)
				]).flat()
			);
			Math.random = () => draws.shift() ?? random();
		},
		{ course, viewport }
	);

	await page.keyboard.press('ArrowRight');
	const game = page.getByRole('region', { name: 'Word snake' });
	const head = game.locator('.head');
	await expect(game).toBeFocused();
	await expect(page.locator('.intro h1')).toBeHidden();
	await expect(intro).toBeHidden();
	expect(await center(head)).toEqual(originalHead);
	expect(await links.boundingBox()).toEqual(originalLinks);
	await expect(game).toHaveCSS('background-image', 'none');
	expect(await game.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
	expect((await head.boundingBox())?.width).toBeCloseTo(90);

	await page.clock.runFor(64);
	const moved = await center(head);
	expect(moved.x).toBeGreaterThan(originalHead.x + 8);
	expect(moved.x).toBeLessThan(originalHead.x + 14);
	expect(moved.y).toBeCloseTo(originalHead.y, 1);
	const shrinking = (await head.boundingBox())!.width;
	expect(shrinking).toBeLessThan(90);
	expect(shrinking).toBeGreaterThan(38);

	for (const [index, word] of words.entries()) await eatApple(page, word, index);

	await expect(game.locator('.segment')).toHaveText(words);
	await expect(game.locator('.apple')).toHaveCount(0);
	expect((await head.boundingBox())?.width).toBeCloseTo(37.8, 1);
	await expect(page.getByRole('status')).toHaveText(`All ${words.length} words collected.`);
	expect(await links.boundingBox()).toEqual(originalLinks);

	await page.keyboard.press('Escape');
	await expect(heading).toBeVisible();
	await expect(portrait).toBeFocused();
});

test('pausing freezes the head, vertical words rotate, and running into one ends the round', async ({
	page
}) => {
	await openGame(page);
	await page.keyboard.press('ArrowDown');
	const head = page.locator('.head');

	await page.getByRole('button', { name: 'Pause' }).press('Enter');
	const paused = await head.boundingBox();
	await page.clock.runFor(1000);
	expect(await head.boundingBox()).toEqual(paused);
	await expect(page.getByRole('status')).toContainText('Paused. 0 /');

	await page.keyboard.press('ArrowDown');
	await page.clock.runFor(550);
	const word = page.locator('.segment').first();
	await expect(word).toHaveText('Hey.');
	const rotation = await word.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform));
	expect(rotation.a).toBeCloseTo(0);
	expect(rotation.b).toBeCloseTo(1);

	await page.keyboard.press('ArrowUp');
	await page.clock.runFor(650);
	await expect(page.getByRole('status')).toContainText('You hit your own body.');
	const crashed = await center(head);
	await page.clock.runFor(500);
	expect(await center(head)).toEqual(crashed);
	await page.getByRole('button', { name: 'Play again' }).press('Enter');
	await expect(page.getByRole('status')).toContainText('0 /');
});

test('the head can pass the intro and crashes at the viewport wall', async ({ page }) => {
	await openGame(page);
	const intro = (await page.locator('.intro').boundingBox())!;
	await page.keyboard.press('ArrowRight');
	await page.clock.runFor(3600);
	await expect(page.getByRole('status')).toContainText('You hit the wall.');
	const head = (await page.locator('.head').boundingBox())!;
	expect(head.x).toBeGreaterThan(intro.x + intro.width);
	expect(head.x + head.width).toBeCloseTo(page.viewportSize()!.width, 1);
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
