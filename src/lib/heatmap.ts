import type { HourPoint } from './pipeline/clean';

export type HeatmapCell = { pm25: number | null; count: number };

export const MIN_SAMPLES = 2;

// Bangladesh is UTC+6 all year, with no daylight saving.
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

/** `cells[day][hour]` in Dhaka time, where day 0 is Sunday. */
export function buildHeatmap(points: HourPoint[]): HeatmapCell[][] {
	const sums = Array.from({ length: 7 }, () =>
		Array.from({ length: 24 }, () => ({ total: 0, count: 0 }))
	);
	for (const { ts, pm25 } of points) {
		const local = new Date(Date.parse(ts) + DHAKA_OFFSET_MS);
		const cell = sums[local.getUTCDay()][local.getUTCHours()];
		cell.total += pm25;
		cell.count += 1;
	}
	return sums.map((day) =>
		day.map(({ total, count }) => ({
			pm25: count >= MIN_SAMPLES ? Math.round((total / count) * 10) / 10 : null,
			count
		}))
	);
}
