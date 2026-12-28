import { describe, expect, it } from 'vitest';
import { buildHeatmap } from './heatmap';

const SUNDAY = 0;

describe('buildHeatmap', () => {
	it('averages by Dhaka weekday and hour, matching a hand calculation', () => {
		// 18:00 UTC on a Saturday is 00:00 on Sunday in Dhaka (UTC+6).
		const cells = buildHeatmap([
			{ ts: '2026-12-12T18:00:00Z', pm25: 100 },
			{ ts: '2026-12-19T18:00:00Z', pm25: 151 },
			{ ts: '2026-12-26T18:00:00Z', pm25: 160 }
		]);

		// (100 + 151 + 160) / 3 = 137
		expect(cells[SUNDAY][0]).toEqual({ pm25: 137, count: 3 });
	});

	it('marks a cell with too few samples as no data', () => {
		const cells = buildHeatmap([{ ts: '2026-12-26T19:00:00Z', pm25: 100 }]);

		expect(cells[SUNDAY][1]).toEqual({ pm25: null, count: 1 });
	});

	it('is always 7 days by 24 hours', () => {
		const cells = buildHeatmap([]);

		expect(cells).toHaveLength(7);
		expect(cells.every((day) => day.length === 24)).toBe(true);
		expect(cells[3][12]).toEqual({ pm25: null, count: 0 });
	});
});
