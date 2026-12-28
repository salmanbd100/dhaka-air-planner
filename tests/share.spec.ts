import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import { preview, type PreviewServer } from 'vite';

type Shared = { name: string; type: string; size: number }[];
type TestWindow = Window & { shared: Shared[]; closeMenu: () => void };

// One port per worker, so that tests can run side by side.
const port = () => 4183 + test.info().parallelIndex;
const { updatedAt } = JSON.parse(readFileSync('static/data/latest.json', 'utf8')) as {
	updatedAt: string;
};
const hoursAfter = (hours: number) => new Date(Date.parse(updatedAt) + hours * 3_600_000);
let server: PreviewServer;

test.beforeEach(async ({ page }) => {
	server = await preview({ preview: { port: port(), strictPort: true }, logLevel: 'error' });
	await page.clock.setFixedTime(hoursAfter(1));
});
test.afterEach(async () => {
	(server.httpServer as Server).closeAllConnections();
	await server.close();
});

const open = (page: Page) => page.goto(`http://localhost:${port()}/`);
const button = (page: Page) => page.getByRole('button', { name: /^(Share|Save) image$/ });
const failure = (page: Page) => page.getByText('Could not share the image');

/** Replaces the device's share menu. `outcome` is the error it ends with, if any. */
const fakeShare = (page: Page, outcome?: string) =>
	page.addInitScript((error) => {
		const win = window as unknown as TestWindow;
		win.shared = [];
		navigator.canShare = () => true;
		navigator.share = async ({ files = [] }: ShareData = {}) => {
			win.shared.push(files.map(({ name, type, size }) => ({ name, type, size })));
			if (error) throw new DOMException('', error);
			await new Promise<void>((resolve) => (win.closeMenu = resolve));
		};
	}, outcome);
const shared = (page: Page) => page.evaluate(() => (window as unknown as TestWindow).shared);

test('saves a square PNG where files cannot be shared', async ({ page }) => {
	await page.addInitScript(() => (navigator.canShare = () => false));
	await open(page);
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Save image' }).click();

	const file = await download;
	expect(file.suggestedFilename()).toMatch(/^dhaka-air-\d{4}-\d{2}-\d{2}-\d{4}\.png$/);
	const png = readFileSync(await file.path());
	expect(png.toString('latin1', 1, 4)).toBe('PNG');
	expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1080]);
});

test('shares one PNG, even after a double tap', async ({ page }) => {
	await fakeShare(page);
	await open(page);
	await page.getByRole('button', { name: 'Share image' }).dblclick();

	await expect.poll(async () => (await shared(page)).length).toBe(1);
	const [[file]] = await shared(page);
	expect(file).toMatchObject({ type: 'image/png' });
	expect(file.size).toBeGreaterThan(1000);

	await expect(button(page)).toHaveAttribute('aria-disabled', 'true');
	await page.evaluate(() => (window as unknown as TestWindow).closeMenu());
	await expect(button(page)).toHaveAttribute('aria-disabled', 'false');
	expect(await shared(page)).toHaveLength(1);
});

test('says nothing when the visitor closes the share menu', async ({ page }) => {
	await fakeShare(page, 'AbortError');
	await open(page);
	await button(page).click();

	await expect.poll(async () => (await shared(page)).length).toBe(1);
	await expect(button(page)).toHaveAttribute('aria-disabled', 'false');
	await expect(failure(page)).toBeHidden();
});

test('says so when sharing fails, and can try again', async ({ page }) => {
	await fakeShare(page, 'NotAllowedError');
	await open(page);
	await button(page).click();
	await expect(failure(page)).toBeVisible();

	await button(page).click();
	await expect.poll(async () => (await shared(page)).length).toBe(2);
});

test('explains the General advice only when another profile is selected', async ({ page }) => {
	await open(page);
	const note = page.getByText('The image shows the General advice');
	await expect(button(page)).toBeVisible();
	await expect(note).toBeHidden();
	await page.getByText('Asthma', { exact: true }).click();
	await expect(note).toBeVisible();
});

test('is not offered for old data', async ({ page }) => {
	await page.clock.setFixedTime(hoursAfter(7));
	await open(page);
	await expect(page.getByRole('alert')).toBeVisible();
	await expect(button(page)).toBeHidden();
});

test('refuses a reading that became old while the page was open', async ({ page }) => {
	await fakeShare(page);
	await open(page);
	await expect(button(page)).toBeVisible();
	await page.clock.setFixedTime(hoursAfter(7));
	await button(page).click();

	await expect(page.getByRole('alert')).toBeVisible();
	await expect(button(page)).toBeHidden();
	expect(await shared(page)).toEqual([]);
});

test('has a link preview that visitors do not store', async ({ page, request }) => {
	const html = await (await request.get(`http://localhost:${port()}/`)).text();
	expect(html).toContain('property="og:image" content="https://air.salmanrahman.com/preview.png"');
	const image = await (await request.get(`http://localhost:${port()}/preview.png`)).body();
	expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1200, 630]);

	await open(page);
	const stored = await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
		const app = (await caches.keys()).find((key) => key.startsWith('app-'))!;
		return (await (await caches.open(app)).keys()).map(({ url }) => new URL(url).pathname);
	});
	expect(stored).toContain('/icons/icon-192.png');
	expect(stored).not.toContain('/preview.png');
});
