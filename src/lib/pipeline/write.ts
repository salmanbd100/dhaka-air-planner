import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { heatmapSchema, latestSchema, seriesSchema, type AirData } from '../schemas';

/** Validates every file before writing any, so a bad run leaves the previous data in place. */
export async function writeData(dir: string, data: AirData): Promise<void> {
	const files = {
		'latest.json': latestSchema.parse(data.latest),
		'series.json': seriesSchema.parse(data.series),
		'heatmap.json': heatmapSchema.parse(data.heatmap)
	};
	await mkdir(dir, { recursive: true });
	for (const [name, content] of Object.entries(files)) {
		await writeFile(join(dir, name), `${JSON.stringify(content)}\n`);
	}
}
