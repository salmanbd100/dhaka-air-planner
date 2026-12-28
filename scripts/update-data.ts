// Refreshes static/data/*.json. A failure exits non-zero and leaves the previous files. If only the
// AI advice fails, the new air data is kept and the page falls back to the rule-based advice. If a
// source is skipped, the fallback's data is kept, but the run still fails so that the owner hears.
// DATA_DIR overrides the output folder, for trial runs.
import Anthropic from '@anthropic-ai/sdk';
import { updateAdvice } from '../src/lib/pipeline/advice';
import { buildData } from '../src/lib/pipeline/build';
import { collect, type Source } from '../src/lib/pipeline/collect';
import { writeData } from '../src/lib/pipeline/write';
import { createOpenAqProvider } from '../src/lib/providers/openAq';
import { createOpenMeteoProvider } from '../src/lib/providers/openMeteo';

// A median of fewer sensors than this is too easily moved by one faulty unit.
const MIN_OPENAQ_STATIONS = 3;

const sources: Source[] = [];
const apiKey = process.env.OPENAQ_API_KEY;
if (apiKey) {
	sources.push({
		name: 'OpenAQ',
		provider: createOpenAqProvider({ apiKey }),
		minStations: MIN_OPENAQ_STATIONS
	});
} else {
	console.warn('OPENAQ_API_KEY is not set, using Open-Meteo only');
}
sources.push({ name: 'Open-Meteo', provider: createOpenMeteoProvider(), minStations: 1 });

const { source, points, skipped } = await collect(sources);

const data = buildData(points, source);
const dir = process.env.DATA_DIR ?? 'static/data';
await writeData(dir, data);
console.log(
	`${source}: ${points.length} hours, PM2.5 ${data.latest.pm25} (AQI ${data.latest.aqi}) at ${data.latest.updatedAt}`
);

for (const reason of skipped) {
	// Actions shows an ::error:: line on the run's page, and ends it at the first line break.
	console.error(`::error::Used ${source} instead. ${reason.replaceAll('\n', ' ')}`);
	process.exitCode = 1;
}

// Actions passes an unset secret as an empty string.
if (process.env.ANTHROPIC_API_KEY) {
	try {
		console.log(`Advice: ${await updateAdvice(dir, data, new Anthropic())}`);
	} catch (error) {
		console.error('Advice failed:', error instanceof Error ? error.message : error);
		process.exitCode = 1;
	}
} else {
	console.warn('ANTHROPIC_API_KEY is not set, skipping the AI advice');
}
