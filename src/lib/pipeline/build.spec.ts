import { describe, expect, it } from 'vitest';
import { heatmapSchema, latestSchema, seriesSchema } from '../schemas';
import { buildData } from './build';

const HOUR = 60 * 60 * 1000;
const newest = Date.parse('2026-12-28T08:00:00Z');
// 40 days of hourly points, oldest first; the value is the age in hours, capped.
const points = Array.from({ length: 40 * 24 }, (_, i) => {
	const age = 40 * 24 - 1 - i;
	return { ts: new Date(newest - age * HOUR).toISOString(), pm25: Math.min(age + 10, 500) };
});

describe('buildData', () => {
	const data = buildData(points, 'OpenAQ');

	it('describes the newest hour', () => {
		expect(data.latest).toEqual({
			updatedAt: '2026-12-28T08:00:00.000Z',
			station: 'Dhaka',
			pm25: 10,
			aqi: 53,
			category: 'moderate',
			source: 'OpenAQ'
		});
	});

	it('cuts the series to 24 hours and 7 days', () => {
		expect(data.series.h24).toHaveLength(24);
		expect(data.series.d7).toHaveLength(7 * 24);
		expect(data.series.h24.at(-1)).toEqual({ ts: data.latest.updatedAt, pm25: 10, aqi: 53 });
	});

	it('builds the heatmap from the last 30 days only', () => {
		const counted = data.heatmap.cells.flat().reduce((sum, cell) => sum + cell.count, 0);

		expect(counted).toBe(30 * 24);
	});

	it('produces files that pass their schemas', () => {
		expect(() => latestSchema.parse(data.latest)).not.toThrow();
		expect(() => seriesSchema.parse(data.series)).not.toThrow();
		expect(() => heatmapSchema.parse(data.heatmap)).not.toThrow();
	});

	it('rejects an empty history', () => {
		expect(() => buildData([], 'OpenAQ')).toThrow('No data');
	});
});
