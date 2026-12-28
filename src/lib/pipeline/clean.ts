import type { Reading } from '../providers/types';

export type HourPoint = { ts: string; pm25: number };

// Far above anything recorded as an hourly city value; such readings are sensor faults.
const MAX_PM25 = 1000;

export function cleanReadings(readings: Reading[]): Reading[] {
	const unique = new Map<string, Reading>();
	for (const r of readings) {
		if (Number.isFinite(r.pm25) && r.pm25 >= 0 && r.pm25 <= MAX_PM25) {
			unique.set(`${r.stationId} ${r.ts}`, r);
		}
	}
	return [...unique.values()];
}

/** One city value per hour: the median station, for hours with at least `minStations`. */
export function hourlyMedian(readings: Reading[], minStations: number): HourPoint[] {
	const hours = Map.groupBy(readings, (r) => r.ts);
	return [...hours]
		.filter(([, rows]) => rows.length >= minStations)
		.map(([ts, rows]) => {
			const values = rows.map((r) => r.pm25).sort((a, b) => a - b);
			const mid = values.length >> 1;
			const median = values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
			return { ts, pm25: Math.round(median * 10) / 10 };
		})
		.sort((a, b) => a.ts.localeCompare(b.ts));
}
