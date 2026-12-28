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

// Stations report late, and the first few to arrive can be far from the city's median.
const MIN_REPORTED = 0.5;
const USUAL_HOURS = 24;

const medianOf = (values: number[]) => {
	const sorted = values.toSorted((a, b) => a - b);
	const mid = sorted.length >> 1;
	return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * One city value per hour: the median station, for hours with at least `minStations`. The newest
 * hours are left out until half the usual number of stations has reported.
 */
export function hourlyMedian(readings: Reading[], minStations: number): HourPoint[] {
	const hours = Map.groupBy(readings, (r) => r.ts);
	const enough = [...hours]
		.filter(([, rows]) => rows.length >= minStations)
		.sort(([a], [b]) => a.localeCompare(b));

	const usual = medianOf(enough.slice(-USUAL_HOURS).map(([, rows]) => rows.length));
	const complete = enough.findLastIndex(([, rows]) => rows.length >= usual * MIN_REPORTED);
	return enough.slice(0, complete + 1).map(([ts, rows]) => ({
		ts,
		pm25: Math.round(medianOf(rows.map((r) => r.pm25)) * 10) / 10
	}));
}
