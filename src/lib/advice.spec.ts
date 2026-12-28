import { describe, expect, it } from 'vitest';
import { describes, LEVEL_SYMBOLS, levelFor, PROFILES } from './advice';
import { AQI_CATEGORIES } from './aqi';

// good, moderate, sensitive, unhealthy, very unhealthy, hazardous
const EXPECTED = {
	general: ['ok', 'ok', 'ok', 'care', 'stay', 'stay'],
	child: ['ok', 'ok', 'care', 'stay', 'stay', 'stay'],
	asthma: ['ok', 'ok', 'care', 'stay', 'stay', 'stay'],
	outdoor: ['ok', 'ok', 'care', 'stay', 'stay', 'stay']
};

describe('levelFor', () => {
	it.each(PROFILES)('follows the design table for %s', (profile) => {
		expect(AQI_CATEGORIES.map((c) => levelFor(c, profile))).toEqual(EXPECTED[profile]);
	});

	it('gives each level its own symbol', () => {
		expect(new Set(Object.values(LEVEL_SYMBOLS)).size).toBe(3);
	});
});

describe('describes', () => {
	const latest = {
		updatedAt: '2026-12-28T08:00:00.000Z',
		station: 'Dhaka',
		pm25: 80,
		aqi: 168,
		category: 'unhealthy',
		source: 'OpenAQ'
	} as const;
	const reading = { updatedAt: latest.updatedAt, pm25: 80, source: 'OpenAQ' } as const;

	it('matches only the reading the advice was written for', () => {
		expect(describes({ reading }, latest)).toBe(true);
		expect(describes({ reading }, { ...latest, updatedAt: '2026-12-28T09:00:00.000Z' })).toBe(
			false
		);
		expect(describes({ reading }, { ...latest, pm25: 81 })).toBe(false);
		expect(describes({ reading }, { ...latest, source: 'Open-Meteo' })).toBe(false);
	});
});
