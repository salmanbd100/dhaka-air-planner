import { z } from 'zod';
import type { AirProvider, Reading } from './types';

const BASE = 'https://api.openaq.org/v3';
const SEARCH = 'coordinates=23.7964,90.4238&radius=25000&parameters_id=2&limit=100';

const locationsSchema = z.object({
	results: z.array(
		z.object({
			id: z.number(),
			datetimeLast: z.object({ utc: z.iso.datetime() }).nullable(),
			sensors: z.array(z.object({ id: z.number(), parameter: z.object({ name: z.string() }) })),
			licenses: z.array(z.object({ name: z.string() })).nullable()
		})
	)
});

const hoursSchema = z.object({
	results: z.array(
		z.object({
			value: z.number().nullable(),
			flagInfo: z.object({ hasFlags: z.boolean() }),
			period: z.object({ datetimeFrom: z.object({ utc: z.iso.datetime() }) })
		})
	)
});

/** Hourly values for every licensed PM2.5 sensor around Dhaka, one station per location. */
export function createOpenAqProvider({
	apiKey,
	fetch: fetchFn = fetch,
	now = () => new Date(),
	sleep = (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms))
}: {
	apiKey: string;
	fetch?: typeof fetch;
	now?: () => Date;
	sleep?: (ms: number) => Promise<void>;
}): AirProvider {
	async function get(path: string): Promise<unknown> {
		const res = await fetchFn(`${BASE}${path}`, {
			headers: { 'X-API-Key': apiKey },
			signal: AbortSignal.timeout(30_000)
		});
		if (!res.ok) throw new Error(`OpenAQ request failed with status ${res.status}`);
		const body: unknown = await res.json();
		if (res.headers.get('x-ratelimit-remaining') === '0') {
			await sleep(Number(res.headers.get('x-ratelimit-reset') ?? 60) * 1000);
		}
		return body;
	}

	async function fetchHistory(days: number): Promise<Reading[]> {
		const from = new Date(now().getTime() - days * 24 * 60 * 60 * 1000);
		const { results: locations } = locationsSchema.parse(await get(`/locations?${SEARCH}`));
		const readings: Reading[] = [];

		// Sequential so that the per-minute rate limit can be honoured.
		for (const location of locations) {
			const sensor = location.sensors.find((s) => s.parameter.name === 'pm25');
			const last = location.datetimeLast;
			// Data without a listed licence gives no terms to republish it under.
			if (!sensor || !location.licenses?.length || !last || Date.parse(last.utc) < from.getTime())
				continue;

			const { results } = hoursSchema.parse(
				await get(`/sensors/${sensor.id}/hours?datetime_from=${from.toISOString()}&limit=1000`)
			);
			for (const { value, flagInfo, period } of results) {
				if (value === null || flagInfo.hasFlags) continue;
				readings.push({
					stationId: `openaq-${location.id}`,
					ts: period.datetimeFrom.utc,
					pm25: value,
					source: 'OpenAQ'
				});
			}
		}

		return readings.sort((a, b) => a.ts.localeCompare(b.ts));
	}

	return {
		fetchHistory,
		async fetchLatest() {
			const readings = await fetchHistory(1);
			const newest = readings.at(-1)?.ts;
			return readings.filter((r) => r.ts === newest);
		}
	};
}
