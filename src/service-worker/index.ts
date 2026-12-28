import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { self } from '$app/service-worker';
import { networkFirst, storeApp } from '../lib/offline';
import { PREVIEW_PATH } from '../lib/site';

const APP = `app-${version}`;
// Kept across versions, so an update never loses the last reading.
const DATA = 'data';

const paths = [...immutable, ...assets, ...prerendered].map(
	({ path }) => new URL(path, self.location.origin).pathname
);
const isData = (path: string) => path.startsWith('/data/');
// Only social sites ask for the preview image, so visitors do not store it.
const appPaths = paths.filter((path) => !isData(path) && path !== PREVIEW_PATH);

self.addEventListener('install', (event) => {
	const saveApp = async () => storeApp(appPaths, version, await caches.open(APP));
	// The first visit fetched its data before this worker existed, so fetch a copy to keep.
	const saveData = async () => {
		const cache = await caches.open(DATA);
		await Promise.allSettled(paths.filter(isData).map((path) => networkFirst(path, cache)));
	};
	event.waitUntil(Promise.all([saveApp(), saveData()]));
});

// Runs once no page uses the old version, so it never deletes files an open page still needs.
self.addEventListener('activate', (event) => {
	const removeOldApps = async () => {
		const old = (await caches.keys()).filter((key) => key !== APP && key !== DATA);
		await Promise.all(old.map((key) => caches.delete(key)));
	};
	event.waitUntil(removeOldApps());
});

self.addEventListener('fetch', (event) => {
	const { origin, pathname } = new URL(event.request.url);
	if (event.request.method !== 'GET' || origin !== self.location.origin) return;

	if (isData(pathname)) {
		const respond = async () =>
			networkFirst(pathname, await caches.open(DATA), {
				waitUntil: (work) => event.waitUntil(work)
			});
		event.respondWith(respond());
	} else if (appPaths.includes(pathname)) {
		const respond = async () =>
			(await (await caches.open(APP)).match(pathname)) ?? fetch(event.request);
		event.respondWith(respond());
	}
});
