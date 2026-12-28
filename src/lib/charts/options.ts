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
import { CATEGORY_INFO, DAYS, formatDhaka, hourLabel } from '../view';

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
	...CATEGORY_INFO[category],
	min: LIMITS[i],
	max: LIMITS[i + 1]
}));

export function trendOption(points: Series['h24']): ChartOption {
	const peak = Math.max(...points.map((p) => p.pm25));
	const top = Math.ceil((peak * 1.15) / 10) * 10;
	return {
		grid: { left: 40, right: 8, top: 12, bottom: 24 },
		tooltip: { confine: true, trigger: 'axis', valueFormatter: (v) => `${String(v)} µg/m³` },
		xAxis: {
			type: 'category',
			boundaryGap: false,
			data: points.map((p) => formatDhaka(p.ts))
		},
		yAxis: { type: 'value', max: top, splitLine: { show: false } },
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
								name: Math.min(b.max, top) - b.min > top * 0.1 ? b.label : '',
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

export function heatmapOption(cells: HeatmapCell[][]): ChartOption {
	return {
		grid: { left: 36, right: 4, top: 4, bottom: 24 },
		tooltip: {
			confine: true,
			formatter: (params) => {
				const { value } = params as unknown as { value: [number, number, number] };
				const [hour, day, pm25] = value;
				return `${DAYS[day]} ${hourLabel(hour)}: ${pm25} µg/m³`;
			}
		},
		xAxis: { type: 'category', data: Array.from({ length: 24 }, (_, h) => String(h)) },
		yAxis: { type: 'category', inverse: true, data: DAYS.map((d) => d.slice(0, 3)) },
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
