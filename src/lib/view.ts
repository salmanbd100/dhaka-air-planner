import { levelFor, type Profile } from './advice';
import type { AqiCategory } from './aqi';
import type { HeatmapCell } from './heatmap';
import { DICTIONARIES, formatDhaka, hourLabel, num, type Lang } from './i18n';
import { SAVED_HEADER } from './offline';
import {
	adviceSchema,
	heatmapSchema,
	latestSchema,
	seriesSchema,
	type Advice,
	type AirData,
	type Series
} from './schemas';

// Colours are the EPA's AQI colours; a symbol and the category name carry the same meaning.
export const CATEGORY_INFO: Record<AqiCategory, { symbol: string; colour: string; ink: string }> = {
	good: { symbol: '●', colour: '#00e400', ink: '#000' },
	moderate: { symbol: '◐', colour: '#ffff00', ink: '#000' },
	'unhealthy-sensitive': { symbol: '▲', colour: '#ff7e00', ink: '#000' },
	unhealthy: { symbol: '◆', colour: '#ff0000', ink: '#000' },
	'very-unhealthy': { symbol: '■', colour: '#8f3f97', ink: '#fff' },
	hazardous: { symbol: '✖', colour: '#7e0023', ink: '#fff' }
};

// SPEC.md section 9.
export const isStale = (updatedAt: string, now = new Date()) =>
	now.getTime() - Date.parse(updatedAt) > 6 * 60 * 60 * 1000;

export function verdictFor(category: AqiCategory, profile: Profile, lang: Lang): string {
	const t = DICTIONARIES[lang];
	const level = levelFor(category, profile);
	// Outdoor workers often cannot stay in, so their top level asks for protection instead.
	return profile === 'outdoor' && level === 'stay' ? t.outdoorStay : t.levels[level];
}

export function seriesSummary(points: Series['h24'], lang: Lang): string {
	const sorted = [...points].sort((a, b) => a.pm25 - b.pm25);
	const low = sorted[0];
	const high = sorted[sorted.length - 1];
	return DICTIONARIES[lang].trendSummary(
		num(lang, low.pm25),
		formatDhaka(lang, low.ts),
		num(lang, high.pm25),
		formatDhaka(lang, high.ts)
	);
}

export function heatmapSummary(cells: HeatmapCell[][], lang: Lang): string {
	const t = DICTIONARIES[lang];
	const slots = cells
		.flatMap((hours, day) => hours.map(({ pm25 }, hour) => ({ day, hour, pm25 })))
		.filter((s): s is { day: number; hour: number; pm25: number } => s.pm25 !== null)
		.sort((a, b) => a.pm25 - b.pm25);
	if (!slots.length) return t.noHistory;
	const say = (s: (typeof slots)[number]) => ({
		day: t.days[s.day],
		hour: hourLabel(lang, s.hour),
		value: num(lang, s.pm25)
	});
	return t.heatmapSummary(say(slots[0]), say(slots[slots.length - 1]));
}

export async function loadData(
	fetchFn: typeof fetch = fetch
): Promise<{ data: AirData; saved: boolean }> {
	let saved = false;
	const get = async (name: string): Promise<unknown> => {
		const res = await fetchFn(`/data/${name}.json`);
		if (!res.ok) throw new Error(`Could not load ${name}: ${res.status}`);
		if (res.headers.has(SAVED_HEADER)) saved = true;
		return res.json();
	};
	const [latest, series, heatmap] = await Promise.all(['latest', 'series', 'heatmap'].map(get));
	return {
		data: {
			latest: latestSchema.parse(latest),
			series: seriesSchema.parse(series),
			heatmap: heatmapSchema.parse(heatmap)
		},
		saved
	};
}

/** The AI text is an extra, so the page carries on without it. */
export async function loadAdvice(fetchFn: typeof fetch = fetch): Promise<Advice | undefined> {
	try {
		const res = await fetchFn('/data/advice.json');
		return res.ok ? adviceSchema.parse(await res.json()) : undefined;
	} catch {
		return undefined;
	}
}
