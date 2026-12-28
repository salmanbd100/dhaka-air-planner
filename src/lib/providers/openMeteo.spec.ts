import { describe, expect, it, vi } from 'vitest';
import fixture from './fixtures/open-meteo.json';
import { createOpenMeteoProvider } from './openMeteo';

// The fixture covers 06:00 to 11:00; the last two hours are forecast at this time.
const now = () => new Date('2026-12-28T09:11:00Z');

function provider(body: unknown = fixture, status = 200) {
	const fetchFn = vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body, { status })));
	return { fetchFn, air: createOpenMeteoProvider({ fetch: fetchFn, now }) };
}

const hourly = (time: string[], pm2_5: (number | null)[]) => ({ hourly: { time, pm2_5 } });

describe('Open-Meteo provider', () => {
	it('maps past hours to readings with UTC timestamps and drops forecast hours', async () => {
		const readings = await provider().air.fetchHistory(1);

		expect(readings.map((r) => r.ts)).toEqual([
			'2026-12-28T06:00:00Z',
			'2026-12-28T07:00:00Z',
			'2026-12-28T08:00:00Z',
			'2026-12-28T09:00:00Z'
		]);
		expect(readings[0]).toEqual({
			stationId: 'open-meteo-dhaka',
			ts: '2026-12-28T06:00:00Z',
			pm25: 83.8,
			source: 'Open-Meteo'
		});
	});

	it('drops hours with no value', async () => {
		const body = hourly(['2026-12-28T07:00', '2026-12-28T08:00'], [null, 50]);

		const readings = await provider(body).air.fetchHistory(1);

		expect(readings.map((r) => r.pm25)).toEqual([50]);
	});

	it('drops hours older than the requested window', async () => {
		const body = hourly(['2026-12-27T09:00', '2026-12-27T10:00'], [40, 41]);

		const readings = await provider(body).air.fetchHistory(1);

		expect(readings.map((r) => r.ts)).toEqual(['2026-12-27T10:00:00Z']);
	});

	it('asks for the requested number of past days at the Dhaka coordinates', async () => {
		const { air, fetchFn } = provider();

		await air.fetchHistory(30);

		const url = new URL(fetchFn.mock.calls[0][0] as string);
		expect(url.searchParams.get('past_days')).toBe('30');
		expect(url.searchParams.get('latitude')).toBe('23.7964');
		expect(url.searchParams.get('longitude')).toBe('90.4238');
		expect(url.searchParams.get('timezone')).toBe('GMT');
	});

	it('returns only the newest past reading from fetchLatest', async () => {
		const readings = await provider().air.fetchLatest();

		expect(readings.map((r) => r.ts)).toEqual(['2026-12-28T09:00:00Z']);
	});

	it('returns nothing from fetchLatest when there is no data', async () => {
		await expect(provider(hourly([], [])).air.fetchLatest()).resolves.toEqual([]);
	});

	it('rejects an HTTP error', async () => {
		await expect(provider({}, 429).air.fetchHistory(1)).rejects.toThrow('429');
	});

	it('rejects a malformed response', async () => {
		await expect(provider({ error: true }).air.fetchHistory(1)).rejects.toThrow();
	});

	it('rejects times and values of different lengths', async () => {
		const body = hourly(['2026-12-28T07:00', '2026-12-28T08:00'], [50]);

		await expect(provider(body).air.fetchHistory(1)).rejects.toThrow();
	});
});
