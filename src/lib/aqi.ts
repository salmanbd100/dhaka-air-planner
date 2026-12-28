// US EPA AQI breakpoints for 24-hour PM2.5, from "Technical Assistance Document for the
// Reporting of Daily Air Quality" (EPA-403/B-26-003, May 2026), Table 6:
// https://document.airnow.gov/technical-assistance-document-for-the-reporting-of-daily-air-quailty.pdf
// This site applies the table to hourly values, so its figures are indicative rather than official.
const BANDS = [
	{ category: 'good', cLow: 0, cHigh: 9.0, iLow: 0, iHigh: 50 },
	{ category: 'moderate', cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
	{ category: 'unhealthy-sensitive', cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
	{ category: 'unhealthy', cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
	{ category: 'very-unhealthy', cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
	{ category: 'hazardous', cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 500 }
] as const;

export type AqiCategory = (typeof BANDS)[number]['category'];
export const AQI_CATEGORIES = BANDS.map((b) => b.category);

export function pm25ToAqi(pm25: number): number {
	if (!Number.isFinite(pm25) || pm25 < 0) throw new RangeError(`Invalid PM2.5: ${pm25}`);
	// Truncate to one decimal place; the epsilon absorbs binary rounding such as 35.5 * 10.
	const c = Math.floor(pm25 * 10 + 1e-9) / 10;
	// Above the last breakpoint the hazardous slope carries on.
	const band = BANDS.find((b) => c <= b.cHigh) ?? BANDS[BANDS.length - 1];
	const slope = (band.iHigh - band.iLow) / (band.cHigh - band.cLow);
	return Math.round(slope * (c - band.cLow) + band.iLow);
}

export function aqiCategory(aqi: number): AqiCategory {
	return (BANDS.find((b) => aqi <= b.iHigh) ?? BANDS[BANDS.length - 1]).category;
}
