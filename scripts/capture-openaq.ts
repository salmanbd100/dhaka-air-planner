// Saves trimmed real OpenAQ responses as test fixtures. The API key is only sent as a header.
// Run with OPENAQ_API_KEY set, like probe-sources.ts.
import { writeFileSync } from 'node:fs';

const BASE = 'https://api.openaq.org/v3';
const FIXTURES = 'src/lib/providers/fixtures';

interface Location {
	datetimeLast: { utc: string } | null;
	sensors: { id: number; parameter: { name: string } }[];
	licenses: { name: string }[] | null;
	owner?: unknown;
}

const key = process.env.OPENAQ_API_KEY;
if (!key) throw new Error('OPENAQ_API_KEY is not set');

async function get<T>(path: string): Promise<{ meta: unknown; results: T[] }> {
	const res = await fetch(`${BASE}${path}`, {
		headers: { 'X-API-Key': key! },
		signal: AbortSignal.timeout(30_000)
	});
	if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${path}`);
	console.log(
		`${path}: rate limit ${res.headers.get('x-ratelimit-remaining')}/${res.headers.get('x-ratelimit-limit')}`
	);
	return res.json() as Promise<{ meta: unknown; results: T[] }>;
}

function save(name: string, body: unknown) {
	writeFileSync(`${FIXTURES}/${name}`, `${JSON.stringify(body, null, '\t')}\n`);
}

const locations = await get<Location>(
	'/locations?coordinates=23.7964,90.4238&radius=25000&parameters_id=2&limit=100'
);
console.log('Licences:', [
	...new Set(locations.results.flatMap((l) => l.licenses?.map((x) => x.name) ?? ['none listed']))
]);

const byAge = [...locations.results].sort((a, b) =>
	(b.datetimeLast?.utc ?? '').localeCompare(a.datetimeLast?.utc ?? '')
);
const live = byAge[0];
const sample = [live, byAge[1], byAge.find((l) => !l.datetimeLast)].filter((l) => l !== undefined);
for (const location of sample) delete location.owner;
save('openaq-locations.json', { meta: locations.meta, results: sample });

const sensor = live.sensors.find((s) => s.parameter.name === 'pm25');
if (!sensor) throw new Error('No PM2.5 sensor on the newest location');

const from = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
save(
	'openaq-hours.json',
	await get(`/sensors/${sensor.id}/hours?datetime_from=${from}&limit=1000`)
);
