import { defineConfig } from '@playwright/test';

// Uses the installed Chrome (GitHub's Ubuntu runners have it), so there is no browser to download.
export default defineConfig({
	testDir: 'tests',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	use: { channel: 'chrome' }
});
