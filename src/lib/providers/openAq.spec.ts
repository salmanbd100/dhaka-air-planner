import { describe, expect, it, vi } from 'vitest';
import hoursFixture from './fixtures/openaq-hours.json';
import locationsFixture from './fixtures/openaq-locations.json';
import { createOpenAqProvider } from './openAq';

// The fixtures hold two live, licensed locations and one that has never reported.
const now = () => new Date('2026-12-28T09:11:00Z');

interface Options {
	locations?: unknown;
	hours?: unknown;
	status?: number;
	headers?: Record<string, string>;
}

function provider({
	locations = locationsFixture,
	hours = hoursFixture,
	status = 200,
	headers
}: Options = {}) {
	const fetchFn = vi.fn<typeof fetch>((input) => {
		const body = (input as string).includes('/locations') ? locations : hours;
		return Promise.resolve(Response.json(body, { status, headers }));
	});
	const sleep = vi.fn<(ms: number) => Promise<void>>(() => Promise.resolve());
	const air = createOpenAqProvider({ apiKey: 'test-key', fetch: fetchFn, now, sleep });
	const urls = () => fetchFn.mock.calls.map((call) => new URL(call[0] as string));
	return { air, fetchFn, sleep, urls };
}

const locationsWith = (change: object) => ({
	results: [{ ...locationsFixture.results[0], ...change }]
});

const row = (from: string, value: number, hasFlags = false) => ({
	value,
	flagInfo: { hasFlags },
	period: { datetimeFrom: { utc: from } }
});

describe('OpenAQ provider', () => {
	it('returns a reading per live location and hour, stamped with the start of the hour', async () => {
		const readings = await provider().air.fetchHistory(1);

		expect(readings).toHaveLength(10);
		expect(readings[0]).toEqual({
			stationId: 'openaq-3194367',
			ts: '2026-12-28T04:00:00Z',
			pm25: 195,
			source: 'OpenAQ'
		});
		expect(new Set(readings.map((r) => r.stationId))).toEqual(
			new Set(['openaq-3194367', 'openaq-6157905'])
		);
	});

	it('orders readings by time across locations', async () => {
		const readings = await provider().air.fetchHistory(1);

		expect(readings.map((r) => r.ts)).toEqual(readings.map((r) => r.ts).sort());
	});

	it('requests the PM2.5 sensor from the start of the window, with the key as a header', async () => {
		const { air, urls, fetchFn } = provider();

		await air.fetchHistory(30);

		expect(urls().map((u) => u.pathname)).toEqual([
			'/v3/locations',
			'/v3/sensors/11106529/hours',
			'/v3/sensors/14839069/hours'
		]);
		expect(urls()[1].searchParams.get('datetime_from')).toBe('2026-11-28T09:11:00.000Z');
		expect(urls()[1].searchParams.get('limit')).toBe('1000');
		expect(fetchFn.mock.calls[0][1]?.headers).toEqual({ 'X-API-Key': 'test-key' });
		expect(urls().join()).not.toContain('test-key');
	});

	it.each([
		['has no licence', { licenses: null }],
		['stopped reporting before the window', { datetimeLast: { utc: '2026-12-01T00:00:00Z' } }],
		['has no PM2.5 sensor', { sensors: [] }]
	])('skips a location that %s', async (_, change) => {
		const { air, fetchFn } = provider({ locations: locationsWith(change) });

		await expect(air.fetchHistory(1)).resolves.toEqual([]);
		expect(fetchFn).toHaveBeenCalledTimes(1);
	});

	it('drops flagged values', async () => {
		const hours = {
			results: [row('2026-12-28T07:00:00Z', 999, true), row('2026-12-28T08:00:00Z', 50)]
		};

		const readings = await provider({ locations: locationsWith({}), hours }).air.fetchHistory(1);

		expect(readings.map((r) => r.pm25)).toEqual([50]);
	});

	it('returns every location in the newest hour from fetchLatest', async () => {
		const readings = await provider().air.fetchLatest();

		expect(readings.map((r) => [r.stationId, r.ts])).toEqual([
			['openaq-3194367', '2026-12-28T08:00:00Z'],
			['openaq-6157905', '2026-12-28T08:00:00Z']
		]);
	});

	it('waits for the rate limit to reset once it is used up', async () => {
		const { air, sleep } = provider({
			headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '12' }
		});

		await air.fetchHistory(1);

		expect(sleep).toHaveBeenCalledWith(12_000);
	});

	it('does not wait while requests remain', async () => {
		const { air, sleep } = provider({ headers: { 'x-ratelimit-remaining': '41' } });

		await air.fetchHistory(1);

		expect(sleep).not.toHaveBeenCalled();
	});

	it('rejects an HTTP error', async () => {
		await expect(provider({ status: 401 }).air.fetchHistory(1)).rejects.toThrow('401');
	});

	it('rejects a malformed response', async () => {
		await expect(provider({ hours: { detail: 'nope' } }).air.fetchHistory(1)).rejects.toThrow();
	});
});
