import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import { preview, type PreviewServer } from 'vite';

// One port per worker, so that tests can run side by side.
const port = () => 4183 + test.info().parallelIndex;
const home = () => `http://localhost:${port()}/`;
let server: PreviewServer;

const start = async () => {
	server = await preview({ preview: { port: port(), strictPort: true }, logLevel: 'error' });
};
// Stopping the server cuts off the worker too, which a page-level offline switch may not.
const stop = async () => {
	(server.httpServer as Server).closeAllConnections();
	await server.close();
};

const notice = (page: Page) => page.getByText('Could not get the latest data');
const reading = (page: Page) =>
	page.getByRole('region', { name: 'Latest reading' }).locator('p').first();
const reconnect = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('online')));

test.beforeEach(start);
test.afterEach(stop);

test('opens with the last data when the network is gone', async ({ page }) => {
	await page.goto(home());
	const before = await reading(page).innerText();
	await expect(notice(page)).toBeHidden();
	await page.evaluate(() => navigator.serviceWorker.ready);

	await stop();
	await page.goto(`${home()}?from=share`);
	await expect(notice(page)).toBeVisible();
	expect(await reading(page).innerText()).toBe(before);
	await expect(page.getByRole('img', { name: /PM2.5 ranged/ }).locator('svg')).toBeVisible();

	await start();
	await reconnect(page);
	await expect(notice(page)).toBeHidden();
});

test('warns about old data when a page is resumed hours later', async ({ page }) => {
	const { updatedAt } = JSON.parse(readFileSync('static/data/latest.json', 'utf8')) as {
		updatedAt: string;
	};
	const hoursAfter = (hours: number) => new Date(Date.parse(updatedAt) + hours * 3_600_000);
	await page.clock.setFixedTime(hoursAfter(1));
	await page.goto(home());
	await expect(reading(page)).toBeVisible();
	await expect(page.getByRole('alert')).toBeHidden();

	await page.clock.setFixedTime(hoursAfter(12));
	await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
	await expect(page.getByRole('alert')).toBeVisible();
});

test.describe('without a service worker', () => {
	test.use({ serviceWorkers: 'block' });

	test('says so when a refresh fails', async ({ page }) => {
		await page.goto(home());
		await expect(reading(page)).toBeVisible();

		await page.route('**/data/*.json', (route) => route.abort());
		await reconnect(page);
		await expect(notice(page)).toBeVisible();
	});

	test('ignores a refresh that a newer one has overtaken', async ({ page }) => {
		await page.goto(home());
		await expect(reading(page)).toBeVisible();

		let fail = () => {};
		await page.route(
			'**/data/latest.json',
			(route) => {
				fail = () => void route.abort();
			},
			{ times: 1 }
		);
		const slow = page.waitForRequest('**/data/latest.json');
		await reconnect(page);
		await slow;
		const newer = page.waitForResponse('**/data/latest.json');
		await reconnect(page);
		await newer;

		const failed = page.waitForEvent('requestfailed');
		fail();
		await failed;
		// Long enough for the page to handle the failure.
		await page.waitForTimeout(300);
		await expect(notice(page)).toBeHidden();
	});
});
