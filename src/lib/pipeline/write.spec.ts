import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildData } from './build';
import { writeData } from './write';

const data = buildData([{ ts: '2026-12-28T08:00:00Z', pm25: 80 }], 'OpenAQ');

describe('writeData', () => {
	let dir: string;
	beforeEach(async () => {
		dir = await mkdtemp(join(tmpdir(), 'air-'));
	});
	afterEach(() => rm(dir, { recursive: true }));

	const read = async (name: string) =>
		JSON.parse(await readFile(join(dir, name), 'utf8')) as unknown;

	it('writes the three data files', async () => {
		await writeData(dir, data);

		expect((await readdir(dir)).sort()).toEqual(['heatmap.json', 'latest.json', 'series.json']);
		expect(await read('latest.json')).toEqual(data.latest);
	});

	it('writes nothing when any file is invalid, keeping the previous ones', async () => {
		await writeFile(join(dir, 'latest.json'), '{"previous":true}');
		const invalid = { ...data, heatmap: { ...data.heatmap, cells: [] } };

		await expect(writeData(dir, invalid)).rejects.toThrow();

		expect(await read('latest.json')).toEqual({ previous: true });
		expect(await readdir(dir)).toEqual(['latest.json']);
	});
});
