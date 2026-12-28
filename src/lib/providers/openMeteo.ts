import { z } from 'zod';
import type { AirProvider, Reading } from './types';

const DHAKA = { latitude: 23.7964, longitude: 90.4238 };

const responseSchema = z.object({
	hourly: z
		.object({
			time: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)),
			pm2_5: z.array(z.number().nullable())
		})
		.refine((h) => h.time.length === h.pm2_5.length, 'time and pm2_5 differ in length')
});

/** Modelled (CAMS) values for a coordinate, not measurements from a monitor. */
export function createOpenMeteoProvider({
	fetch: fetchFn = fetch,
	now = () => new Date()
}: { fetch?: typeof fetch; now?: () => Date } = {}): AirProvider {
	async function fetchHistory(days: number): Promise<Reading[]> {
		const params = new URLSearchParams({
			latitude: String(DHAKA.latitude),
			longitude: String(DHAKA.longitude),
			hourly: 'pm2_5',
			past_days: String(days),
			forecast_days: '1',
			timezone: 'GMT'
		});
		const res = await fetchFn(
			`https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`,
			{ signal: AbortSignal.timeout(30_000) }
		);
		if (!res.ok) throw new Error(`Open-Meteo request failed with status ${res.status}`);
		const { hourly } = responseSchema.parse(await res.json());

		const end = now().getTime();
		const start = end - days * 24 * 60 * 60 * 1000;

		return hourly.time.flatMap((time, i) => {
			const pm25 = hourly.pm2_5[i];
			const ts = `${time}:00Z`;
			const at = Date.parse(ts);
			// The response runs to the end of today, so later hours are forecast.
			if (pm25 === null || at > end || at < start) return [];
			return [{ stationId: 'open-meteo-dhaka', ts, pm25, source: 'Open-Meteo' }];
		});
	}

	return {
		fetchHistory,
		fetchLatest: async () => (await fetchHistory(1)).slice(-1)
	};
}
