import { describe, expect, it } from 'vitest';
import { cleanReadings, hourlyMedian } from './clean';

const reading = (stationId: string, pm25: number, ts = '2026-12-28T08:00:00Z') => ({
	stationId,
	ts,
	pm25,
	source: 'OpenAQ'
});

describe('cleanReadings', () => {
	it.each([-1, 1000.1, NaN])('drops the implausible value %f', (pm25) => {
		expect(cleanReadings([reading('a', pm25)])).toEqual([]);
	});

	it('keeps values at the limits', () => {
		expect(cleanReadings([reading('a', 0), reading('b', 1000)])).toHaveLength(2);
	});

	it('keeps one reading per station and hour, the last one given', () => {
		const cleaned = cleanReadings([reading('a', 10), reading('a', 20)]);

		expect(cleaned.map((r) => r.pm25)).toEqual([20]);
	});
});

describe('hourlyMedian', () => {
	it('takes the middle station, so one faulty sensor does not move the value', () => {
		const readings = [reading('a', 80), reading('b', 90), reading('c', 900)];

		expect(hourlyMedian(readings, 3)).toEqual([{ ts: '2026-12-28T08:00:00Z', pm25: 90 }]);
	});

	it('averages the two middle values and rounds to one decimal', () => {
		const readings = [reading('a', 10), reading('b', 20.1), reading('c', 20.2), reading('d', 99)];

		expect(hourlyMedian(readings, 1)[0].pm25).toBe(20.2);
	});

	it('leaves out hours with too few stations', () => {
		expect(hourlyMedian([reading('a', 80), reading('b', 90)], 3)).toEqual([]);
	});

	it('returns hours oldest first', () => {
		const readings = [
			reading('a', 2, '2026-12-28T09:00:00Z'),
			reading('a', 1, '2026-12-28T07:00:00Z')
		];

		expect(hourlyMedian(readings, 1).map((p) => p.pm25)).toEqual([1, 2]);
	});
});
