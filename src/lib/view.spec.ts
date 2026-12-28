import { describe, expect, it } from 'vitest';
import { AQI_CATEGORIES } from './aqi';
import { buildData } from './pipeline/build';
import {
	CATEGORY_INFO,
	formatDhaka,
	heatmapSummary,
	isStale,
	loadData,
	seriesSummary
} from './view';

const data = buildData(
	[
		{ ts: '2026-12-28T07:00:00Z', pm25: 40 },
		{ ts: '2026-12-28T08:00:00Z', pm25: 90 }
	],
	'OpenAQ'
);

describe('CATEGORY_INFO', () => {
	it('gives every category its own label, symbol and advice, so colour is not the only signal', () => {
		const infos = AQI_CATEGORIES.map((c) => CATEGORY_INFO[c]);

		for (const key of ['label', 'symbol', 'advice'] as const) {
			expect(new Set(infos.map((i) => i[key])).size).toBe(AQI_CATEGORIES.length);
		}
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

describe('formatDhaka', () => {
	it('shows the time in Dhaka, whatever the visitor time zone', () => {
		expect(formatDhaka('2026-12-28T18:30:00Z')).toBe('Tue 29 Dec, 00:30');
	});
});

describe('seriesSummary', () => {
	it('names the lowest and highest hours', () => {
		expect(seriesSummary(data.series.h24)).toBe(
			'PM2.5 ranged from 40 µg/m³ (Mon 28 Dec, 13:00) to 90 µg/m³ (Mon 28 Dec, 14:00).'
		);
	});
});

describe('heatmapSummary', () => {
	const cells = Array.from({ length: 7 }, () =>
		Array.from({ length: 24 }, () => ({ pm25: null as number | null, count: 0 }))
	);

	it('says when there is not enough history', () => {
		expect(heatmapSummary(cells)).toBe('Not enough history yet to compare hours.');
	});

	it('names the cleanest and most polluted slots', () => {
		cells[0][5] = { pm25: 20, count: 4 };
		cells[2][18] = { pm25: 150, count: 4 };

		expect(heatmapSummary(cells)).toBe(
			'Usually cleanest on Sunday at 05:00 (20 µg/m³) and most polluted on Tuesday at 18:00 (150 µg/m³).'
		);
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
		await expect(loadData(fetchFrom(files))).resolves.toEqual(data);
	});

	it.each([
		['is missing', undefined],
		['is the empty placeholder', { updatedAt: null, pm25: null }]
	])('rejects when a file %s', async (_, latest) => {
		await expect(loadData(fetchFrom({ ...files, '/data/latest.json': latest }))).rejects.toThrow();
	});
});
