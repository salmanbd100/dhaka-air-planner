import { describe, expect, it, vi } from 'vitest';
import type { Reading } from '../providers/types';
import type { DataSource } from '../schemas';
import { collect, type Source } from './collect';

const now = new Date('2026-12-28T09:00:00Z');

function source(name: DataSource, result: Reading[] | Error, minStations = 1) {
	const fetchHistory = vi.fn(() =>
		result instanceof Error ? Promise.reject(result) : Promise.resolve(result)
	);
	const provider = { fetchHistory, fetchLatest: fetchHistory };
	return { name, minStations, provider, fetchHistory } satisfies Source & {
		fetchHistory: typeof fetchHistory;
	};
}

const at = (ts: string, pm25 = 50): Reading => ({ stationId: 'a', ts, pm25, source: 'x' });
const fresh = [at('2026-12-28T08:00:00Z')];

describe('collect', () => {
	it('uses the first source when it is fresh, fetching 30 days once', async () => {
		const primary = source('OpenAQ', fresh);
		const fallback = source('Open-Meteo', fresh);

		const result = await collect([primary, fallback], now);

		expect(result).toEqual({
			source: 'OpenAQ',
			points: [{ ts: '2026-12-28T08:00:00Z', pm25: 50 }],
			skipped: []
		});
		expect(primary.fetchHistory).toHaveBeenCalledExactlyOnceWith(30);
		expect(fallback.fetchHistory).not.toHaveBeenCalled();
	});

	it.each([
		['fails', new Error('boom'), 'boom'],
		['is empty', [], 'no data'],
		['is more than 3 hours old', [at('2026-12-28T05:00:00Z')], 'stale'],
		['has only implausible values', [at('2026-12-28T08:00:00Z', -1)], 'no data']
	])('falls back when the first source %s', async (_, result, reason) => {
		const collected = await collect([source('OpenAQ', result), source('Open-Meteo', fresh)], now);

		expect(collected.source).toBe('Open-Meteo');
		expect(collected.skipped[0]).toContain(`OpenAQ: ${reason}`);
	});

	it('applies the station minimum of each source', async () => {
		const collected = await collect([source('OpenAQ', fresh, 3), source('Open-Meteo', fresh)], now);

		expect(collected.source).toBe('Open-Meteo');
	});

	it('fails when no source is usable', async () => {
		await expect(collect([source('OpenAQ', new Error('boom'))], now)).rejects.toThrow('boom');
	});
});
