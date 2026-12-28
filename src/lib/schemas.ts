import { z } from 'zod';
import { AQI_CATEGORIES } from './aqi';

const pm25 = z.number().min(0).max(1000);
const aqi = z.int().min(0);
const point = z.object({ ts: z.iso.datetime(), pm25, aqi });
const source = z.enum(['OpenAQ', 'Open-Meteo']);

export const latestSchema = z.object({
	updatedAt: z.iso.datetime(),
	station: z.literal('Dhaka'),
	pm25,
	aqi,
	category: z.enum(AQI_CATEGORIES),
	source
});

export const seriesSchema = z.object({
	source,
	h24: z.array(point).min(1),
	d7: z.array(point).min(1)
});

export const heatmapSchema = z.object({
	source,
	timezone: z.literal('Asia/Dhaka'),
	cells: z
		.array(z.array(z.object({ pm25: pm25.nullable(), count: z.int().min(0) })).length(24))
		.length(7)
});

export type DataSource = z.infer<typeof source>;
export type Latest = z.infer<typeof latestSchema>;
export type Series = z.infer<typeof seriesSchema>;
export type Heatmap = z.infer<typeof heatmapSchema>;
export type AirData = { latest: Latest; series: Series; heatmap: Heatmap };
