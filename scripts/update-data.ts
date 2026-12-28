// Refreshes static/data/*.json. A failure exits non-zero and leaves the previous files.
// DATA_DIR overrides the output folder, for trial runs.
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
for (const reason of skipped) console.warn(`Skipped ${reason}`);

const data = buildData(points, source);
await writeData(process.env.DATA_DIR ?? 'static/data', data);
console.log(
	`${source}: ${points.length} hours, PM2.5 ${data.latest.pm25} (AQI ${data.latest.aqi}) at ${data.latest.updatedAt}`
);
