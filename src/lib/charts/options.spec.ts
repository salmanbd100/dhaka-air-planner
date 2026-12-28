import { describe, expect, it } from 'vitest';
import { heatmapOption, trendOption } from './options';

describe('trendOption', () => {
	it('plots PM2.5 against Dhaka time, with a band for each category up to the data', () => {
		const option = trendOption([{ ts: '2026-12-28T07:00:00Z', pm25: 40, aqi: 112 }], 'en');

		expect(option.xAxis).toMatchObject({ data: ['Mon 28 Dec, 13:00'] });
		expect(option.series).toMatchObject([{ type: 'line', data: [40] }]);
		expect(JSON.stringify(option.series)).toContain('Unhealthy for sensitive groups');
	});
});

describe('trendOption in Bangla', () => {
	it('translates the dates and band names', () => {
		const option = trendOption([{ ts: '2026-12-28T07:00:00Z', pm25: 40, aqi: 112 }], 'bn');

		expect(JSON.stringify(option.xAxis)).toContain('১৩:০০');
		expect(JSON.stringify(option.series)).toContain('সংবেদনশীলদের জন্য অস্বাস্থ্যকর');
	});
});

describe('heatmapOption', () => {
	it('plots only the cells that have data, as hour, day and value', () => {
		const cells = Array.from({ length: 7 }, () =>
			Array.from({ length: 24 }, () => ({ pm25: null as number | null, count: 0 }))
		);
		cells[2][18] = { pm25: 150, count: 4 };

		expect(heatmapOption(cells, 'en').series).toMatchObject([{ data: [[18, 2, 150]] }]);
	});
});
