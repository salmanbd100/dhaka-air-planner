export type Reading = { stationId: string; ts: string; pm25: number; source: string };

export interface AirProvider {
	fetchLatest(): Promise<Reading[]>;
	fetchHistory(days: number): Promise<Reading[]>;
}
