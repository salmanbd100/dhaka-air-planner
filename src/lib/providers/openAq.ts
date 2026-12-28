import { z } from 'zod';
import type { AirProvider, Reading } from './types';

const BASE = 'https://api.openaq.org/v3';
const SEARCH = 'coordinates=23.7964,90.4238&radius=25000&parameters_id=2&limit=100';

// These limits also keep a run in which OpenAQ hangs within the workflow's 15 minutes.
const TIMEOUT_MS = 20_000;
const ATTEMPTS = 2;
const RETRY_MS = 2000;
/** Above this share of failed sensors the city value is no longer trusted. */
const MAX_FAILED = 0.25;

class RequestError extends Error {
	/** Left out when the same request would fail again. */
	readonly retryMs?: number;

	constructor(status: number, retryMs?: number) {
		super(`OpenAQ request failed with status ${status}`);
		this.retryMs = retryMs;
	}
}

const resetMs = (res: Response) => Number(res.headers.get('x-ratelimit-reset') ?? 60) * 1000;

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
	sleep = (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
	warn = console.warn
}: {
	apiKey: string;
	fetch?: typeof fetch;
	now?: () => Date;
	sleep?: (ms: number) => Promise<void>;
	warn?: (message: string) => void;
}): AirProvider {
	async function request(path: string): Promise<unknown> {
		const res = await fetchFn(`${BASE}${path}`, {
			headers: { 'X-API-Key': apiKey },
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		if (res.status === 429) throw new RequestError(res.status, resetMs(res));
		if (!res.ok) throw new RequestError(res.status, res.status >= 500 ? RETRY_MS : undefined);
		const body: unknown = await res.json();
		if (res.headers.get('x-ratelimit-remaining') === '0') {
			await sleep(resetMs(res));
		}
		return body;
	}

	async function get(path: string): Promise<unknown> {
		for (let attempt = 1; ; attempt++) {
			try {
				return await request(path);
			} catch (error) {
				// Anything but an HTTP status is a dropped connection, a timeout or a broken body.
				const wait = error instanceof RequestError ? error.retryMs : RETRY_MS;
				if (wait === undefined || attempt === ATTEMPTS) throw error;
				await sleep(wait);
			}
		}
	}

	async function fetchHistory(days: number): Promise<Reading[]> {
		const from = new Date(now().getTime() - days * 24 * 60 * 60 * 1000);
		const { results: locations } = locationsSchema.parse(await get(`/locations?${SEARCH}`));
		const live = locations.flatMap(({ id, sensors, licenses, datetimeLast }) => {
			const sensor = sensors.find((s) => s.parameter.name === 'pm25');
			// Data without a listed licence gives no terms to republish it under.
			if (!sensor || !licenses?.length || !datetimeLast) return [];
			if (Date.parse(datetimeLast.utc) < from.getTime()) return [];
			return [{ locationId: id, sensorId: sensor.id }];
		});
		const readings: Reading[] = [];
		let failed = 0;

		// Sequential so that the per-minute rate limit can be honoured.
		for (const { locationId, sensorId } of live) {
			let results: z.infer<typeof hoursSchema>['results'];
			try {
				({ results } = hoursSchema.parse(
					await get(`/sensors/${sensorId}/hours?datetime_from=${from.toISOString()}&limit=1000`)
				));
			} catch (error) {
				failed += 1;
				const reason = error instanceof Error ? error.message : String(error);
				if (failed > live.length * MAX_FAILED) {
					throw new Error(`${failed} of ${live.length} sensors failed, the last with: ${reason}`, {
						cause: error
					});
				}
				warn(`OpenAQ: left out sensor ${sensorId}: ${reason}`);
				continue;
			}
			for (const { value, flagInfo, period } of results) {
				if (value === null || flagInfo.hasFlags) continue;
				readings.push({
					stationId: `openaq-${locationId}`,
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
