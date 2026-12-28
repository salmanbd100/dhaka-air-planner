import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { networkFirst, SAVED_HEADER, storeApp } from './offline';

const URL = '/data/latest.json';

function fakeCache(saved?: unknown) {
	const store = new Map<string, Response>();
	if (saved) store.set(URL, Response.json(saved));
	return {
		store,
		match: (key: RequestInfo | globalThis.URL) =>
			Promise.resolve(store.get(key as string)?.clone()),
		put: vi.fn((key: RequestInfo | globalThis.URL, response: Response) => {
			store.set(key as string, response);
			return Promise.resolve();
		})
	};
}

const later = (response: Response, ms: number) => () =>
	new Promise<Response>((resolve) => setTimeout(() => resolve(response), ms));

describe('networkFirst', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it('returns and saves a fresh answer', async () => {
		const cache = fakeCache({ n: 1 });
		const response = await networkFirst(URL, cache, {
			fetchFn: () => Promise.resolve(Response.json({ n: 2 }))
		});

		expect(await response.json()).toEqual({ n: 2 });
		expect(response.headers.get(SAVED_HEADER)).toBeNull();
		expect(await cache.store.get(URL)?.json()).toEqual({ n: 2 });
	});

	it.each([
		['the network fails', () => Promise.reject(new TypeError('offline'))],
		['the server fails', () => Promise.resolve(new Response('', { status: 500 }))],
		['the host sends a page instead', () => Promise.resolve(new Response('<!doctype html>'))]
	])('returns the saved copy, marked and unchanged, when %s', async (_, fetchFn) => {
		const cache = fakeCache({ n: 1 });
		const response = await networkFirst(URL, cache, { fetchFn });

		expect(response.headers.get(SAVED_HEADER)).toBe('1');
		expect(await response.json()).toEqual({ n: 1 });
		expect(cache.put).not.toHaveBeenCalled();
	});

	it('returns the saved copy after 4 seconds and keeps the late answer for next time', async () => {
		const cache = fakeCache({ n: 1 });
		const work: Promise<unknown>[] = [];
		const pending = networkFirst(URL, cache, {
			fetchFn: later(Response.json({ n: 2 }), 9000),
			waitUntil: (promise) => work.push(promise)
		});
		await vi.advanceTimersByTimeAsync(4000);

		expect(await (await pending).json()).toEqual({ n: 1 });

		await vi.advanceTimersByTimeAsync(5000);
		await Promise.all(work);

		expect(await cache.store.get(URL)?.json()).toEqual({ n: 2 });
	});

	it('keeps waiting for a slow network when nothing is saved', async () => {
		const pending = networkFirst(URL, fakeCache(), {
			fetchFn: later(Response.json({ n: 2 }), 9000)
		});
		await vi.advanceTimersByTimeAsync(9000);

		expect(await (await pending).json()).toEqual({ n: 2 });
	});

	it('passes the answer or the error on when nothing is saved', async () => {
		const missing = await networkFirst(URL, fakeCache(), {
			fetchFn: () => Promise.resolve(new Response('', { status: 404 }))
		});

		expect(missing.status).toBe(404);
		await expect(
			networkFirst(URL, fakeCache(), { fetchFn: () => Promise.reject(new TypeError('offline')) })
		).rejects.toThrow('offline');
	});

	it('always asks the server, because the browser cache would pass old data off as fresh', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ n: 2 }));
		await networkFirst(URL, fakeCache());

		expect(fetchSpy).toHaveBeenCalledWith(URL, { cache: 'no-cache' });
		fetchSpy.mockRestore();
	});

	it('still returns a fresh answer when storage is full', async () => {
		const cache = fakeCache();
		cache.put.mockRejectedValue(new Error('QuotaExceededError'));
		const response = await networkFirst(URL, cache, {
			fetchFn: () => Promise.resolve(Response.json({ n: 2 }))
		});

		expect(await response.json()).toEqual({ n: 2 });
	});
});

describe('storeApp', () => {
	const page = (body: string) => new Response(body, { headers: { 'content-type': 'text/html' } });
	const script = () => new Response('1', { headers: { 'content-type': 'text/javascript' } });
	const serve = (files: Record<string, () => Response>) => (url: string) =>
		Promise.resolve(files[url]());

	it('stores every file', async () => {
		const cache = fakeCache();
		const fetchFn = serve({ '/': () => page('app v2'), '/a.js': script });
		await storeApp(['/', '/a.js'], 'v2', cache, fetchFn);

		expect([...cache.store.keys()].sort()).toEqual(['/', '/a.js']);
	});

	it.each([
		[
			'a file is missing',
			{ '/': () => page('v2'), '/a.js': () => new Response('', { status: 404 }) }
		],
		[
			'the host sends a page for a missing file',
			{ '/': () => page('v2'), '/a.js': () => page('v2') }
		],
		['the page is from another version', { '/': () => page('v1'), '/a.js': script }]
	])('stores nothing when %s', async (_, files) => {
		const cache = fakeCache();

		await expect(storeApp(['/', '/a.js'], 'v2', cache, serve(files))).rejects.toThrow();
		expect(cache.put).not.toHaveBeenCalled();
	});
});
