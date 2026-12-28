import type { AqiCategory } from './aqi';
import type { HeatmapCell } from './heatmap';
import { heatmapSchema, latestSchema, seriesSchema, type AirData, type Series } from './schemas';

// Colours are the EPA's AQI colours; label and symbol carry the same meaning without them.
export const CATEGORY_INFO: Record<
	AqiCategory,
	{ label: string; symbol: string; colour: string; ink: string; advice: string }
> = {
	good: {
		label: 'Good',
		symbol: '●',
		colour: '#00e400',
		ink: '#000',
		advice: 'A good time to be outside and to open the windows.'
	},
	moderate: {
		label: 'Moderate',
		symbol: '◐',
		colour: '#ffff00',
		ink: '#000',
		advice: 'Fine for most people; if you are very sensitive, ease off long hard exercise.'
	},
	'unhealthy-sensitive': {
		label: 'Unhealthy for sensitive groups',
		symbol: '▲',
		colour: '#ff7e00',
		ink: '#000',
		advice: 'Children, older people and anyone with asthma should cut back on time outdoors.'
	},
	unhealthy: {
		label: 'Unhealthy',
		symbol: '◆',
		colour: '#ff0000',
		ink: '#000',
		advice: 'Limit exercise outdoors and consider a well-fitted mask.'
	},
	'very-unhealthy': {
		label: 'Very unhealthy',
		symbol: '■',
		colour: '#8f3f97',
		ink: '#fff',
		advice: 'Avoid exercise outdoors, keep windows closed and wear a mask if you go out.'
	},
	hazardous: {
		label: 'Hazardous',
		symbol: '✖',
		colour: '#7e0023',
		ink: '#fff',
		advice: 'Stay indoors if you can, with windows closed.'
	}
};

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

const dhaka = new Intl.DateTimeFormat('en-GB', {
	timeZone: 'Asia/Dhaka',
	weekday: 'short',
	day: 'numeric',
	month: 'short',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23'
});

export function formatDhaka(ts: string): string {
	const part = Object.fromEntries(dhaka.formatToParts(new Date(ts)).map((p) => [p.type, p.value]));
	return `${part.weekday} ${part.day} ${part.month}, ${part.hour}:${part.minute}`;
}

// SPEC.md section 9.
export const isStale = (updatedAt: string, now = new Date()) =>
	now.getTime() - Date.parse(updatedAt) > 6 * 60 * 60 * 1000;

export function seriesSummary(points: Series['h24']): string {
	const sorted = [...points].sort((a, b) => a.pm25 - b.pm25);
	const say = (p: Series['h24'][number]) => `${p.pm25} µg/m³ (${formatDhaka(p.ts)})`;
	return `PM2.5 ranged from ${say(sorted[0])} to ${say(sorted[sorted.length - 1])}.`;
}

export function heatmapSummary(cells: HeatmapCell[][]): string {
	const slots = cells
		.flatMap((hours, day) => hours.map(({ pm25 }, hour) => ({ day, hour, pm25 })))
		.filter((s): s is { day: number; hour: number; pm25: number } => s.pm25 !== null)
		.sort((a, b) => a.pm25 - b.pm25);
	if (!slots.length) return 'Not enough history yet to compare hours.';
	const say = (s: (typeof slots)[number]) =>
		`on ${DAYS[s.day]} at ${hourLabel(s.hour)} (${s.pm25} µg/m³)`;
	return `Usually cleanest ${say(slots[0])} and most polluted ${say(slots[slots.length - 1])}.`;
}

export async function loadData(fetchFn: typeof fetch = fetch): Promise<AirData> {
	const get = async (name: string): Promise<unknown> => {
		const res = await fetchFn(`/data/${name}.json`);
		if (!res.ok) throw new Error(`Could not load ${name}: ${res.status}`);
		return res.json();
	};
	const [latest, series, heatmap] = await Promise.all(['latest', 'series', 'heatmap'].map(get));
	return {
		latest: latestSchema.parse(latest),
		series: seriesSchema.parse(series),
		heatmap: heatmapSchema.parse(heatmap)
	};
}
