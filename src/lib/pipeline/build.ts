import { aqiCategory, pm25ToAqi } from '../aqi';
import { buildHeatmap } from '../heatmap';
import type { AirData, DataSource } from '../schemas';
import type { HourPoint } from './clean';

const HOUR = 60 * 60 * 1000;

/** Turns hourly city values, oldest first, into the contents of the data files. */
export function buildData(points: HourPoint[], source: DataSource): AirData {
	const newest = points.at(-1);
	if (!newest) throw new Error('No data to build from');

	const end = Date.parse(newest.ts);
	const within = (hours: number) => points.filter((p) => Date.parse(p.ts) > end - hours * HOUR);
	const toPoint = ({ ts, pm25 }: HourPoint) => ({
		ts: new Date(ts).toISOString(),
		pm25,
		aqi: pm25ToAqi(pm25)
	});
	const { ts, pm25, aqi } = toPoint(newest);

	return {
		latest: {
			updatedAt: ts,
			station: 'Dhaka',
			pm25,
			aqi,
			category: aqiCategory(aqi),
			source
		},
		series: { source, h24: within(24).map(toPoint), d7: within(7 * 24).map(toPoint) },
		heatmap: { source, timezone: 'Asia/Dhaka', cells: buildHeatmap(within(30 * 24)) }
	};
}
