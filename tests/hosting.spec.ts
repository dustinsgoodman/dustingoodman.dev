import { expect, test } from '@playwright/test';
import config from '../astro.config.mjs';

// Headers and redirects come from netlify.toml and dist/_redirects, which only
// Netlify applies, so these run against a deploy preview (BASE_URL) only.
test.skip(!process.env.BASE_URL, 'needs a Netlify deploy (BASE_URL)');

test('hashed assets are cached for a year', async ({ request }) => {
	const html = await (await request.get('/')).text();
	const asset = html.match(/\/_astro\/[^"']+\.css/)?.[0];
	expect(asset).toBeTruthy();
	const response = await request.get(asset!);
	expect(response.headers()['cache-control']).toContain('immutable');
	expect(response.headers()['cache-control']).toContain('max-age=31536000');
});

test('pages send the security headers', async ({ request }) => {
	const headers = (await request.get('/')).headers();
	expect(headers['x-content-type-options']).toBe('nosniff');
	expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
	expect(headers['content-security-policy']).toContain(
		"frame-ancestors 'self'"
	);
	expect(headers['permissions-policy']).toContain('camera=()');
});

for (const [from, to] of Object.entries(config.redirects ?? {})) {
	const target = typeof to === 'string' ? to : to.destination;
	test(`${from} answers with a 301`, async ({ request }) => {
		const response = await request.get(from, { maxRedirects: 0 });
		expect(response.status()).toBe(301);
		expect(new URL(response.headers().location, 'http://x').pathname).toMatch(
			new RegExp(`^${target}/?$`)
		);
	});
}
