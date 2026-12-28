// Checks which source has recent Dhaka PM2.5 data (SPEC.md M1).
// Run: npx tsx --env-file=.env scripts/probe-sources.ts

const LAT = 23.7964;
const LON = 90.4238;

interface Location {
	id: number;
	name: string;
	isMonitor: boolean;
	provider: { name: string };
	datetimeFirst: { utc: string } | null;
	datetimeLast: { utc: string } | null;
}

async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
	const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
	if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
	return res.json();
}

async function probeOpenMeteo() {
	const data = (await getJson(
		`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${LAT}&longitude=${LON}&hourly=pm2_5&past_days=30&forecast_days=1&timezone=GMT`
	)) as { hourly: { time: string[]; pm2_5: (number | null)[] } };
	const now = new Date().toISOString().slice(0, 16);
	const past = data.hourly.time
		.map((time, i) => ({ time, pm25: data.hourly.pm2_5[i] }))
		.filter((r) => r.time <= now && r.pm25 !== null);
	console.log(`Open-Meteo (modelled): ${past.length} hours, latest`, past.at(-1));
}

async function probeOpenAq() {
	const key = process.env.OPENAQ_API_KEY;
	if (!key) {
		console.log('OpenAQ: skipped, OPENAQ_API_KEY is not set');
		return;
	}
	const data = (await getJson(
		`https://api.openaq.org/v3/locations?coordinates=${LAT},${LON}&radius=25000&parameters_id=2&limit=100`,
		{ 'X-API-Key': key }
	)) as { results: Location[] };
	console.log(`OpenAQ: ${data.results.length} PM2.5 locations within 25 km`);
	console.table(
		data.results
			.map((l) => ({
				id: l.id,
				name: l.name,
				provider: l.provider.name,
				monitor: l.isMonitor,
				first: l.datetimeFirst?.utc,
				last: l.datetimeLast?.utc
			}))
			.sort((a, b) => (b.last ?? '').localeCompare(a.last ?? ''))
	);
}

await probeOpenMeteo();
await probeOpenAq();
