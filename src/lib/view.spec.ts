import { describe, expect, it } from 'vitest';
import { AQI_CATEGORIES } from './aqi';
import { buildData } from './pipeline/build';
import { SAVED_HEADER } from './offline';
import {
	CATEGORY_INFO,
	heatmapSummary,
	isStale,
	loadAdvice,
	loadData,
	seriesSummary,
	verdictFor
} from './view';

const data = buildData(
	[
		{ ts: '2026-12-28T07:00:00Z', pm25: 40 },
		{ ts: '2026-12-28T08:00:00Z', pm25: 90 }
	],
	'OpenAQ'
);

describe('CATEGORY_INFO', () => {
	it('gives every category its own symbol, so colour is not the only signal', () => {
		const symbols = AQI_CATEGORIES.map((c) => CATEGORY_INFO[c].symbol);

		expect(new Set(symbols).size).toBe(AQI_CATEGORIES.length);
	});
});

describe('isStale', () => {
	const updated = '2026-12-28T00:00:00Z';

	it('is false up to 6 hours', () => {
		expect(isStale(updated, new Date('2026-12-28T06:00:00Z'))).toBe(false);
	});

	it('is true after 6 hours', () => {
		expect(isStale(updated, new Date('2026-12-28T06:00:01Z'))).toBe(true);
	});
});

describe('seriesSummary', () => {
	it('names the lowest and highest hours', () => {
		expect(seriesSummary(data.series.h24, 'en')).toBe(
			'PM2.5 ranged from 40 µg/m³ (Mon 28 Dec, 13:00) to 90 µg/m³ (Mon 28 Dec, 14:00).'
		);
	});
});

describe('heatmapSummary', () => {
	const cells = Array.from({ length: 7 }, () =>
		Array.from({ length: 24 }, () => ({ pm25: null as number | null, count: 0 }))
	);

	it('says when there is not enough history', () => {
		expect(heatmapSummary(cells, 'en')).toBe('Not enough history yet to compare hours.');
	});

	it('names the cleanest and most polluted slots', () => {
		cells[0][5] = { pm25: 20, count: 4 };
		cells[2][18] = { pm25: 150, count: 4 };

		expect(heatmapSummary(cells, 'en')).toBe(
			'Usually cleanest on Sunday at 05:00 (20 µg/m³) and most polluted on Tuesday at 18:00 (150 µg/m³).'
		);
		expect(heatmapSummary(cells, 'bn')).toContain('রবিবার ০৫:০০-এ (২০ µg/m³)');
	});
});

describe('loadData', () => {
	const files: Record<string, unknown> = {
		'/data/latest.json': data.latest,
		'/data/series.json': data.series,
		'/data/heatmap.json': data.heatmap
	};
	const fetchFrom = (source: Record<string, unknown>) => (input: RequestInfo | URL) => {
		const body = source[input as string];
		return Promise.resolve(body ? Response.json(body) : new Response('', { status: 404 }));
	};

	it('loads and validates the three files', async () => {
		await expect(loadData(fetchFrom(files))).resolves.toEqual({ data, saved: false });
	});

	it('reports when any file is a saved copy', async () => {
		const fetchFn = async (input: RequestInfo | URL) => {
			const response = await fetchFrom(files)(input);
			if (input === '/data/series.json') response.headers.set(SAVED_HEADER, '1');
			return response;
		};

		expect((await loadData(fetchFn)).saved).toBe(true);
	});

	it.each([
		['is missing', undefined],
		['is the empty placeholder', { updatedAt: null, pm25: null }]
	])('rejects when a file %s', async (_, latest) => {
		await expect(loadData(fetchFrom({ ...files, '/data/latest.json': latest }))).rejects.toThrow();
	});
});

describe('verdictFor', () => {
	it('asks outdoor workers to protect themselves where others stay in', () => {
		expect(verdictFor('unhealthy', 'child', 'en')).toBe('Stay in');
		expect(verdictFor('unhealthy', 'outdoor', 'en')).toBe('Protect yourself');
		expect(verdictFor('good', 'outdoor', 'en')).toBe('OK to go out');
	});
});

describe('loadAdvice', () => {
	const each = { general: 'a', child: 'b', asthma: 'c', outdoor: 'd' };
	const { updatedAt, pm25, source } = data.latest;
	const advice = {
		en: each,
		bn: each,
		reading: { updatedAt, pm25, source },
		generatedAt: updatedAt
	};
	const serve = (body: string, status = 200) =>
		(() => Promise.resolve(new Response(body, { status }))) as typeof fetch;

	it('returns valid advice', async () => {
		expect(await loadAdvice(serve(JSON.stringify(advice)))).toEqual(advice);
	});

	it('returns nothing when the file is missing or malformed', async () => {
		expect(await loadAdvice(serve('', 404))).toBeUndefined();
		expect(await loadAdvice(serve('<html>'))).toBeUndefined();
		expect(await loadAdvice(serve('{}'))).toBeUndefined();
	});
});
