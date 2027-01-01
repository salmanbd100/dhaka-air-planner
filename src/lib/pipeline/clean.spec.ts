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

	describe('while stations are still reporting the newest hours', () => {
		const at = (hour: number) => new Date(Date.UTC(2026, 11, 27, hour)).toISOString();
		const hours = (counts: number[]) =>
			counts.flatMap((count, hour) =>
				Array.from({ length: count }, (_, i) => reading(`s${i}`, 50, at(hour)))
			);
		const kept = (counts: number[]) => hourlyMedian(hours(counts), 3).map((p) => p.ts);

		it('leaves out newest hours with under half the usual stations', () => {
			expect(kept([40, 40, 40, 19, 3])).toEqual([at(0), at(1), at(2)]);
		});

		it('keeps a newest hour with half the usual stations', () => {
			expect(kept([40, 40, 40, 20])).toHaveLength(4);
		});

		it('keeps thin hours in the past, which no more reports will change', () => {
			expect(kept([40, 5, 40, 40])).toHaveLength(4);
		});

		it('takes the usual number from the last day, so a smaller network is accepted', () => {
			expect(kept([...Array<number>(48).fill(40), ...Array<number>(24).fill(10)])).toHaveLength(72);
		});
	});
});
