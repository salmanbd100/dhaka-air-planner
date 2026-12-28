import type { AirProvider } from '../providers/types';
import type { DataSource } from '../schemas';
import { cleanReadings, hourlyMedian, type HourPoint } from './clean';

export type Source = { name: DataSource; provider: AirProvider; minStations: number };

const HISTORY_DAYS = 30;
// SPEC.md section 1: data is never more than 3 hours old.
const MAX_AGE_MS = 3 * 60 * 60 * 1000;

/** The hourly history from the first source that works and is fresh. */
export async function collect(
	sources: Source[],
	now = new Date()
): Promise<{ source: DataSource; points: HourPoint[]; skipped: string[] }> {
	const skipped: string[] = [];
	for (const { name, provider, minStations } of sources) {
		try {
			const readings = await provider.fetchHistory(HISTORY_DAYS);
			const points = hourlyMedian(cleanReadings(readings), minStations);
			const newest = points.at(-1);
			if (!newest) skipped.push(`${name}: no data`);
			else if (now.getTime() - Date.parse(newest.ts) > MAX_AGE_MS)
				skipped.push(`${name}: stale, newest is ${newest.ts}`);
			else return { source: name, points, skipped };
		} catch (error) {
			skipped.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
		}
	}
	throw new Error(`No usable source. ${skipped.join('; ')}`);
}
