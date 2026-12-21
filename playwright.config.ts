import { defineConfig, devices } from '@playwright/test';

// BASE_URL points the tests at a deployed site, such as a Netlify deploy
// preview. Without it they run against `astro preview` of the local build.
const baseURL = process.env.BASE_URL ?? 'http://localhost:4321';

export default defineConfig({
	testDir: 'tests',
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	// A test that only passes on retry still fails the run, so it gets looked at.
	failOnFlakyTests: !!process.env.CI,
	reporter: process.env.CI ? [['github'], ['list']] : 'list',
	use: { baseURL, trace: 'retain-on-failure' },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: process.env.BASE_URL
		? undefined
		: {
				// Astro moves `preview` to the background when it detects an AI agent,
				// which Playwright reads as the server exiting.
				command:
					'env -u AI_AGENT -u CLAUDECODE pnpm exec astro preview --port 4321',
				url: baseURL,
				reuseExistingServer: !process.env.CI,
			},
});
