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

async function eatApple(page: Page, word: string, collected: number, paceScale: number) {
	const apple = page.locator('.apple');
	const mouth = page.locator('.mouth-anchor');
	const segments = page.locator('.segment');
	await expect(apple).toHaveText(word);

	// Steer toward the rendered apple with real key events and animation frames.
	// There is no scripted route or dependency on where apples spawn.
	for (let attempt = 0; attempt < 16; attempt++) {
		if ((await segments.count()) > collected) return;
		expect(await page.getByRole('status').innerText()).not.toMatch(/You hit/);
		if (await page.locator('.apple.swallowing').count()) {
			await page.clock.runFor(100);
			continue;
		}
		const target = await center(apple);
		const current = await center(mouth);
		const x = target.x - current.x;
		const y = target.y - current.y;
		const horizontal = Math.abs(x) >= Math.abs(y);
		const delta = horizontal ? x : y;
		await page.keyboard.press(
			horizontal ? (x < 0 ? 'ArrowLeft' : 'ArrowRight') : y < 0 ? 'ArrowUp' : 'ArrowDown'
		);
		const pace = (190 + collected * 5) * paceScale;
		await page.clock.runFor(Math.min(550, Math.max(45, ((Math.abs(delta) - 8) / pace) * 1000)));
	}
	await expect(segments).toHaveCount(collected + 1);
}

test('the portrait glides from its real homepage position and eats all the words in order', async ({
	page
}) => {
	test.slow();
	await page.emulateMedia({ reducedMotion: 'reduce' });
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
		...[850, 950, 1050, 1140].map((x) => [x, originalHead.y + 7.2]),
		...[385, 480, 580].map((y) => [1107, y]),
		...[1040, 915, 790, 665, 540, 415, 290, 165].map((x) => [x, 548]),
		...[480, 395, 310, 225, 168, 112, 56].map((y) => [178, y])
	];
	await page.evaluate(
		({ course, viewport }) => {
			const random = Math.random;
			const draws = course.flatMap(([x, y]) =>
				Array.from({ length: 16 }, () => [
					(x - 60) / (viewport.width - 120),
					(y - 40) / (viewport.height - 80)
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
	await expect(head).toHaveCSS('width', '90px');
	await expect(head).toHaveCSS('height', '111px');

	await page.clock.runFor(64);
	const moved = await center(head);
	expect(moved.x).toBeGreaterThan(originalHead.x + 5);
	expect(moved.x).toBeLessThan(originalHead.x + 10);
	expect(moved.y).toBeCloseTo(originalHead.y, 1);
	await expect(head).toHaveCSS('width', '90px');
	await expect(head).toHaveCSS('height', '111px');

	for (const [index, word] of words.entries()) await eatApple(page, word, index, 0.7);

	await expect(game.locator('.segment')).toHaveText(words);
	await expect(game.locator('.apple')).toHaveCount(0);
	await expect(head).toHaveCSS('width', '90px');
	await expect(head).toHaveCSS('height', '111px');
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
	await page.clock.runFor(220);
	await expect(head.locator('svg')).toHaveAttribute('data-expression', 'bite');
	const normalApple = (await page.locator('.apple').boundingBox())!.width;
	await page.clock.runFor(140);
	await expect(page.locator('.apple.swallowing')).toHaveCount(1);
	await expect(head.locator('.mouth-window')).toHaveCSS('clip-path', /^polygon\(/);
	const tilt = await head.evaluate(
		(element) => new DOMMatrix(getComputedStyle(element).transform).b
	);
	expect(Math.abs(tilt)).toBeGreaterThan(0.05);
	expect((await page.locator('.apple').boundingBox())!.width).toBeLessThan(normalApple);
	await expect(page.locator('.segment')).toHaveCount(0);
	await page.clock.runFor(150);
	const word = page.locator('.segment').first();
	await expect(word).toHaveText('Hey.');
	await expect(head.locator('svg')).toHaveAttribute('data-expression', 'neutral');
	const rotation = await word.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform));
	expect(rotation.a).toBeCloseTo(0);
	expect(rotation.b).toBeCloseTo(1);

	await page.keyboard.press('ArrowUp');
	await page.clock.runFor(650);
	await expect(page.getByRole('status')).toContainText('You hit your own body.');
	await expect(page.locator('.segment.hit')).toHaveText('Hey.');
	await expect(page.locator('.crash-burst > span')).toHaveCount(8);
	const crashed = await center(head);
	await page.clock.runFor(500);
	expect(await center(head)).toEqual(crashed);
	await page.getByRole('button', { name: 'Play again' }).press('Enter');
	await expect(page.getByRole('status')).toContainText('0 /');
});

test('the full-size portrait leads with its mouth in all four directions', async ({ page }) => {
	await openGame(page);
	const head = page.locator('.head');
	const mouth = page.locator('.mouth-anchor');
	for (const [key, x, y] of [
		['ArrowRight', 1, 0],
		['ArrowDown', 0, 1],
		['ArrowLeft', -1, 0],
		['ArrowUp', 0, -1]
	] as const) {
		await page.keyboard.press(key);
		await page.clock.runFor(192);
		const face = await center(head);
		const opening = await center(mouth);
		expect((opening.x - face.x) * x + (opening.y - face.y) * y).toBeGreaterThan(30);
		await page.keyboard.press('Escape');
	}
});

test('the head can pass the intro and crashes at the viewport wall', async ({ page }) => {
	await openGame(page);
	const intro = (await page.locator('.intro').boundingBox())!;
	await page.keyboard.press('ArrowRight');
	await page.clock.runFor(3600);
	await expect(page.getByRole('status')).toContainText('You hit the wall.');
	await expect(page.locator('.crash-burst')).toHaveCount(0);
	const head = (await page.locator('.head').boundingBox())!;
	expect(head.x).toBeGreaterThan(intro.x + intro.width);
	expect(head.x + head.width).toBeCloseTo(page.viewportSize()!.width, 1);
});

test('wide screens cover more of the viewport while narrow screens keep the existing speed', async ({
	page
}) => {
	await openGame(page);
	const head = page.locator('.head');
	const distances: number[] = [];
	for (const width of [360, 1280, 3840]) {
		await page.setViewportSize({ width, height: 720 });
		await page.keyboard.press('ArrowRight');
		const start = await center(head);
		await page.clock.runFor(320);
		distances.push((await center(head)).x - start.x);
		if (width !== 3840) await page.keyboard.press('Escape');
	}

	const [phone, desktop, wide] = distances;
	expect(phone).toBeCloseTo(desktop, 0);
	expect(wide / 3840).toBeGreaterThan(1.35 * (desktop / 1280));

	await page.clock.runFor(3300);
	await expect(page.getByRole('status')).toContainText('You hit the wall.');
	await expect(page.locator('.segment').first()).toHaveText('Hey.');
});

test('the portrait blinks briefly at independently chosen intervals', async ({ page }) => {
	await page.addInitScript(() => {
		const draws = [0, 2 ** 31];
		Object.defineProperty(crypto, 'getRandomValues', {
			value: (values: Uint32Array) => {
				values[0] = draws.shift() ?? 0;
				return values;
			}
		});
	});
	await page.clock.install();
	await page.clock.pauseAt(new Date(Date.now() + 1000));
	await page.goto('/', { waitUntil: 'networkidle' });
	const portrait = page.getByRole('img', { name: /Pixel portrait/ });

	await expect(portrait).toHaveAttribute('data-expression', 'neutral');
	await page.clock.runFor(3200);
	await expect(portrait).toHaveAttribute('data-expression', 'blink');
	await page.clock.runFor(125);
	await expect(portrait).toHaveAttribute('data-expression', 'neutral');
	await page.clock.runFor(5000);
	await expect(portrait).toHaveAttribute('data-expression', 'neutral');
	await page.clock.runFor(850);
	await expect(portrait).toHaveAttribute('data-expression', 'blink');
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
