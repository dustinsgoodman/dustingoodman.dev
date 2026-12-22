import { expect, test } from '@playwright/test';
import config from '../astro.config.mjs';

// Only the site itself is under test. Analytics, tweets, players and Netlify's
// preview toolbar can hang and keep a page from finishing loading.
test.beforeEach(async ({ page, baseURL }) => {
	const origin = new URL(baseURL ?? '').origin;
	await page.route('**/*', (route) =>
		route.request().url().startsWith(origin) ? route.continue() : route.abort()
	);
});

const isDark = (page: import('@playwright/test').Page) =>
	page.evaluate(() => document.documentElement.classList.contains('dark'));

test('theme toggle switches to dark and keeps it across pages', async ({
	page,
}) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/');
	expect(await isDark(page)).toBe(false);

	await page.locator('header .themeToggle').first().click();
	expect(await isDark(page)).toBe(true);

	await page.getByRole('link', { name: 'Blog', exact: true }).first().click();
	await expect(page).toHaveURL(/\/blog\/?$/);
	expect(await isDark(page)).toBe(true);

	await page.reload();
	expect(await isDark(page)).toBe(true);
});

test('mobile menu opens with the navigation links', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const menu = page.locator('#mobile-nav-menu');
	await expect(menu).toBeHidden();

	await page.getByRole('button', { name: 'Open navigation menu' }).click();
	await expect(menu).toBeVisible();
	await menu.getByRole('link', { name: 'Talks' }).click();
	await expect(page).toHaveURL(/\/talks\/?$/);
});

test('home page card shows the newest post or talk', async ({ page }) => {
	const dateIn = async (locator: import('@playwright/test').Locator) =>
		Date.parse(
			(await locator.innerText()).match(/[a-z]{3} \d{1,2}, \d{4}/i)![0]
		);
	await page.goto('/');
	const shown = await dateIn(page.locator('#latest'));
	const post = await dateIn(page.locator('#blog article').first());
	await page.goto('/talks/');
	const talk = await dateIn(page.locator('#appearances article').first());

	expect(shown).toBe(Math.max(post, talk));
});

test('"Read more" expands a talk card', async ({ page }) => {
	await page.goto('/talks/');
	const cards = page.locator('article');
	const index = await cards.evaluateAll((all) =>
		all.findIndex((card) => card.textContent?.includes('Read more'))
	);
	const card = cards.nth(index);
	const before = (await card.innerText()).length;

	await card.getByRole('button', { name: 'Read more' }).click();
	await expect(card.getByRole('button', { name: 'Read less' })).toBeVisible();
	expect((await card.innerText()).length).toBeGreaterThan(before);
});

test('talks filter by type and year', async ({ page }) => {
	await page.goto('/talks/');
	const items = page.locator('#appearances article');
	const total = await items.count();

	await page.getByRole('button', { name: 'Podcasts', exact: true }).click();
	const podcasts = page.locator('#appearances article:visible');
	await expect(podcasts.first()).toBeVisible();
	expect(await podcasts.count()).toBeLessThan(total);
	for (const kind of await podcasts.evaluateAll((all) =>
		all.map((item) => (item as HTMLElement).dataset.kind)
	))
		expect(kind).toBe('podcast');

	await page.getByRole('button', { name: 'All', exact: true }).click();
	await page.getByLabel('Year').selectOption('2021');
	for (const year of await page
		.locator('#appearances article:visible')
		.evaluateAll((all) =>
			all.map((item) => (item as HTMLElement).dataset.year)
		))
		expect(year).toBe('2021');
	await expect(page.locator('[data-year-group]:visible h2')).toHaveText([
		'2021',
	]);
	await expect(page.locator('#appearance-count')).toHaveText(
		new RegExp(
			`^${await page.locator('#appearances article:visible').count()} appearance`
		)
	);
});

test('talk players load only when played', async ({ page }) => {
	await page.goto('/talks/');
	await expect(page.locator('#appearances iframe')).toHaveCount(0);
	const play = page.getByRole('button', { name: /^Play/ }).first();
	const title = await play.getAttribute('data-title');
	await play.click();
	await expect(page.locator('#appearances iframe')).toHaveCount(1);
	await expect(page.locator('#appearances iframe')).toHaveAttribute(
		'title',
		title!
	);
});

test('speaking page copies the bio', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto('/talks/');
	await page
		.getByRole('link', { name: 'Speaker info, bio and headshot' })
		.click();
	await expect(page).toHaveURL(/\/speaking\/$/);
	await page.getByRole('button', { name: 'Copy bio' }).click();
	await expect(page.getByRole('button', { name: 'Bio copied' })).toBeVisible();
	const copied = await page.evaluate(() => navigator.clipboard.readText());
	expect(copied).toBe((await page.locator('#speaker-bio').innerText()).trim());
});

test('code block copy button copies the code', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto('/blog/20220420-debugging-serverless-funtions/');
	const code = page.locator('pre.astro-code code').first();

	await page.locator('.copy-code').first().click();
	const copied = await page.evaluate(() => navigator.clipboard.readText());
	expect(copied).toBe(await code.innerText());
});

for (const [from, to] of Object.entries(config.redirects ?? {})) {
	const target = typeof to === 'string' ? to : to.destination;
	test(`redirect ${from} reaches ${target}`, async ({ page }) => {
		await page.goto(from);
		await expect(page).toHaveURL(new RegExp(`${target}/?$`));
		await expect(page.locator('h1')).not.toBeEmpty();
	});
}

test('unknown pages return the 404 page', async ({ page }) => {
	const response = await page.goto('/no-such-page/');
	expect(response?.status()).toBe(404);
	await expect(page).toHaveTitle('Not found | Dustin Goodman');
	await expect(page.locator('header')).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(
		'Page not found'
	);
	await page.getByRole('link', { name: 'Read the blog' }).click();
	await expect(page).toHaveURL(/\/blog\/$/);
});
