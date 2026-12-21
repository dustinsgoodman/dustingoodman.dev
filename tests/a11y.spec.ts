import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Known violations, counted per page, colour scheme and rule. A count above
// its baseline fails the test; run with A11Y_UPDATE=1 to rewrite the file
// after fixing some.
const BASELINE_FILE = path.resolve('tests/a11y-baseline.json');
type Baseline = Record<string, Record<string, number>>;
const baseline: Baseline = JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8'));
const update = !!process.env.A11Y_UPDATE;
const found: Baseline = {};

const PAGES = [
	'/',
	'/about/',
	'/blog/',
	'/blog/20220420-debugging-serverless-funtions/',
	'/talks/',
	'/speaking/',
];

test.describe.configure({ mode: 'serial' });

for (const scheme of ['light', 'dark'] as const)
	for (const path of PAGES) {
		const key = `${scheme} ${path}`;
		test(`a11y ${key}`, async ({ page, baseURL }) => {
			const origin = new URL(baseURL ?? '').origin;
			await page.route('**/*', (route) =>
				route.request().url().startsWith(origin)
					? route.continue()
					: route.abort()
			);
			await page.emulateMedia({ colorScheme: scheme });
			await page.goto(path);
			await page.waitForFunction(() =>
				[...document.querySelectorAll('astro-island')].every((island) =>
					island.textContent?.trim()
				)
			);
			const { violations } = await new AxeBuilder({ page })
				.withTags(['wcag2a', 'wcag2aa'])
				.exclude('iframe')
				.analyze();

			const counts = Object.fromEntries(
				violations.map((v) => [v.id, v.nodes.length])
			);
			found[key] = counts;
			const known = baseline[key] ?? {};
			for (const [rule, count] of Object.entries(known))
				if ((counts[rule] ?? 0) < count)
					test.info().annotations.push({
						type: 'fixed',
						description: `${rule}: ${count} → ${counts[rule] ?? 0}; lower the baseline`,
					});
			if (update) return;

			const regressions = violations
				.filter((v) => v.nodes.length > (known[v.id] ?? 0))
				.map(
					(v) =>
						`${v.id} (${v.nodes.length}, baseline ${known[v.id] ?? 0}): ${v.help}\n  ${v.nodes
							.slice(0, 3)
							.map((n) => n.target.join(' '))
							.join('\n  ')}`
				);
			expect(regressions, regressions.join('\n')).toEqual([]);
		});
	}

test.afterAll(() => {
	if (update)
		fs.writeFileSync(BASELINE_FILE, JSON.stringify(found, null, '\t') + '\n');
});
