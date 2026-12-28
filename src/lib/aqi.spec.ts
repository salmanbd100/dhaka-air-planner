import { describe, expect, it } from 'vitest';
import { aqiCategory, pm25ToAqi } from './aqi';

describe('pm25ToAqi', () => {
	it.each([
		[0, 0],
		[9.0, 50],
		[9.1, 51],
		[35.4, 100],
		[35.5, 101],
		[55.4, 150],
		[55.5, 151],
		[125.4, 200],
		[125.5, 201],
		[225.4, 300],
		[225.5, 301],
		[325.4, 500]
	])('converts the breakpoint %f µg/m³ to %i', (pm25, aqi) => {
		expect(pm25ToAqi(pm25)).toBe(aqi);
	});

	it('truncates to one decimal place before converting', () => {
		expect(pm25ToAqi(9.09)).toBe(50);
		expect(pm25ToAqi(35.49)).toBe(100);
	});

	it('keeps the hazardous slope above 500', () => {
		expect(pm25ToAqi(425.3)).toBe(699);
	});

	it.each([-1, NaN, Infinity])('rejects %f', (pm25) => {
		expect(() => pm25ToAqi(pm25)).toThrow(RangeError);
	});
});

describe('aqiCategory', () => {
	it.each([
		[0, 'good'],
		[50, 'good'],
		[51, 'moderate'],
		[100, 'moderate'],
		[101, 'unhealthy-sensitive'],
		[150, 'unhealthy-sensitive'],
		[151, 'unhealthy'],
		[200, 'unhealthy'],
		[201, 'very-unhealthy'],
		[300, 'very-unhealthy'],
		[301, 'hazardous'],
		[699, 'hazardous']
	])('puts AQI %i in %s', (aqi, category) => {
		expect(aqiCategory(aqi)).toBe(category);
	});
});
