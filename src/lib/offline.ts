/** Set on a response that came from the saved copy, so the page can say so. */
export const SAVED_HEADER = 'x-dap-saved';

type Options = {
	fetchFn?: (url: string) => Promise<Response>;
	timeout?: number;
	/** Keeps the service worker alive until a late answer has been saved. */
	waitUntil?: (work: Promise<unknown>) => void;
};

// The browser's own cache can answer while offline, which would pass old data off as fresh.
const askServer = (url: string) => fetch(url, { cache: 'no-cache' });

// Some hosts answer 200 with an HTML page for a missing file, so the status is not enough.
async function isJson(response: Response): Promise<boolean> {
	if (!response.ok) return false;
	try {
		await response.clone().json();
		return true;
	} catch {
		return false;
	}
}

/** The network's JSON, or the saved copy if the network fails, is slow or sends something else. */
export async function networkFirst(
	url: string,
	cache: Pick<Cache, 'match' | 'put'>,
	{ fetchFn = askServer, timeout = 4000, waitUntil }: Options = {}
): Promise<Response> {
	const network = fetchFn(url).then(async (response) => {
		const usable = await isJson(response);
		// Full storage only costs the saved copy; the visitor still gets the fresh answer.
		if (usable) await cache.put(url, response.clone()).catch(() => {});
		return { response, usable };
	});
	const settled = network.catch(() => undefined);
	waitUntil?.(settled);

	let timer: ReturnType<typeof setTimeout> | undefined;
	const slow = new Promise<undefined>((resolve) => {
		timer = setTimeout(() => resolve(undefined), timeout);
	});
	const first = await Promise.race([settled, slow]);
	clearTimeout(timer);
	if (first?.usable) return first.response;

	const saved = await cache.match(url);
	if (!saved) return (await network).response;
	return new Response(saved.body, {
		headers: { 'content-type': 'application/json', [SAVED_HEADER]: '1' }
	});
}

/**
 * Saves the app's files, or none of them. A failed install leaves the visitor on what they had, but
 * one wrong file would be served from the saved copy until the next release.
 */
export async function storeApp(
	paths: string[],
	version: string,
	cache: Pick<Cache, 'put'>,
	fetchFn: (url: string) => Promise<Response> = askServer
): Promise<void> {
	const files = await Promise.all(
		paths.map(async (path) => {
			const response = await fetchFn(path);
			const isPage = response.headers.get('content-type')?.includes('text/html') ?? false;
			// In the middle of a deploy the host can send a page for a missing file, or an old page.
			const right = path === '/' ? (await response.clone().text()).includes(version) : !isPage;
			if (!response.ok || !right) throw new Error(`Unexpected answer for ${path}`);
			return { path, response };
		})
	);
	await Promise.all(files.map(({ path, response }) => cache.put(path, response)));
}
