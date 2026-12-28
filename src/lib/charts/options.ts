import type { ComposeOption } from 'echarts/core';
import type { HeatmapSeriesOption, LineSeriesOption } from 'echarts/charts';
import type {
	AriaComponentOption,
	GridComponentOption,
	MarkAreaComponentOption,
	TooltipComponentOption,
	VisualMapComponentOption
} from 'echarts/components';
import { AQI_CATEGORIES } from '../aqi';
import type { HeatmapCell } from '../heatmap';
import type { Series } from '../schemas';
import { DICTIONARIES, formatDhaka, hourLabel, num, type Lang } from '../i18n';
import { CATEGORY_INFO } from '../view';

export type ChartOption = ComposeOption<
	| LineSeriesOption
	| HeatmapSeriesOption
	| AriaComponentOption
	| GridComponentOption
	| MarkAreaComponentOption
	| TooltipComponentOption
	| VisualMapComponentOption
>;

// Lower and upper PM2.5 of each category, in the order of AQI_CATEGORIES.
const LIMITS = [0, 9, 35.4, 55.4, 125.4, 225.4, 1000];
const bands = AQI_CATEGORIES.map((category, i) => ({
	category,
	...CATEGORY_INFO[category],
	min: LIMITS[i],
	max: LIMITS[i + 1]
}));

export function trendOption(points: Series['h24'], lang: Lang): ChartOption {
	const t = DICTIONARIES[lang];
	const peak = Math.max(...points.map((p) => p.pm25));
	const top = Math.ceil((peak * 1.15) / 10) * 10;
	return {
		grid: { left: 40, right: 8, top: 12, bottom: 24 },
		tooltip: {
			confine: true,
			trigger: 'axis',
			valueFormatter: (v) => `${num(lang, Number(v))} µg/m³`
		},
		xAxis: {
			type: 'category',
			boundaryGap: false,
			data: points.map((p) => formatDhaka(lang, p.ts))
		},
		yAxis: {
			type: 'value',
			max: top,
			splitLine: { show: false },
			axisLabel: { formatter: (v: number) => num(lang, v) }
		},
		series: [
			{
				type: 'line',
				name: 'PM2.5',
				data: points.map((p) => p.pm25),
				showSymbol: false,
				lineStyle: { width: 2, color: '#18181b' },
				itemStyle: { color: '#18181b' },
				markArea: {
					silent: true,
					label: { position: 'insideTopLeft', color: '#3f3f46', fontSize: 10 },
					data: bands
						.filter((b) => b.min < top)
						.map((b) => [
							{
								// A band too thin for its label would print it over the axis.
								name: Math.min(b.max, top) - b.min > top * 0.1 ? t.categories[b.category] : '',
								yAxis: b.min,
								itemStyle: { color: b.colour, opacity: 0.18 }
							},
							{ yAxis: Math.min(b.max, top) }
						])
				}
			}
		]
	};
}

export function heatmapOption(cells: HeatmapCell[][], lang: Lang): ChartOption {
	const t = DICTIONARIES[lang];
	return {
		grid: { left: 36, right: 4, top: 4, bottom: 24 },
		tooltip: {
			confine: true,
			formatter: (params) => {
				const { value } = params as unknown as { value: [number, number, number] };
				const [hour, day, pm25] = value;
				return `${t.days[day]} ${hourLabel(lang, hour)}: ${num(lang, pm25)} µg/m³`;
			}
		},
		xAxis: { type: 'category', data: Array.from({ length: 24 }, (_, h) => num(lang, h)) },
		yAxis: { type: 'category', inverse: true, data: t.daysShort },
		// The legend is in the page, with labels and symbols.
		visualMap: {
			type: 'piecewise',
			show: false,
			dimension: 2,
			pieces: bands.map((b) => ({ gt: b.min, lte: b.max, color: b.colour }))
		},
		series: [
			{
				type: 'heatmap',
				itemStyle: { borderColor: '#fff', borderWidth: 2 },
				data: cells.flatMap((hours, day) =>
					hours.flatMap(({ pm25 }, hour) => (pm25 === null ? [] : [[hour, day, pm25]]))
				)
			}
		]
	};
}
