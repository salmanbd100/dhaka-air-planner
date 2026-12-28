import { describe, expect, it } from 'vitest';
import { LEVEL_SYMBOLS, levelFor, PROFILES } from './advice';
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
