import { describe, expect, it } from 'vitest';
import { bn } from './bn';
import { en } from './en';
import { formatDhaka, formatDhakaYear, hourLabel, num } from './index';

// Names and units that stay in Latin script.
const KEPT = /OpenAQ|Open-Meteo|AirGradient|CAMS|CC BY|US Public Domain|US EPA|PM2\.5|µg\/m³|AQI/g;

const strings = (value: unknown): string[] => {
	if (typeof value === 'string') return [value];
	if (typeof value === 'function') return [];
	return Object.values(value as object).flatMap(strings);
};

describe('dictionaries', () => {
	it('leave nothing in English in the Bangla text', () => {
		const slot = { day: 'ক', hour: '১', value: '২' };
		const all = [
			...strings(bn),
			bn.trendSummary('১', 'ক', '২', 'খ'),
			bn.heatmapSummary(slot, slot)
		];

		expect(all.filter((s) => /[A-Za-z]/.test(s.replace(KEPT, '')))).toEqual([]);
	});

	it('have no empty strings', () => {
		expect([...strings(en), ...strings(bn)].filter((s) => !s.trim())).toEqual([]);
	});
});

describe('general advice', () => {
	it('warns sensitive people, because it is the default profile', () => {
		expect(en.advice.general.moderate).toContain('sensitive');
		expect(en.advice.general['unhealthy-sensitive']).toMatch(/Children, older people .* asthma/);
		expect(bn.advice.general.moderate).toContain('সংবেদনশীল');
		expect(bn.advice.general['unhealthy-sensitive']).toMatch(/শিশু, বয়স্ক .* হাঁপানি/);
	});
});

describe('num', () => {
	it('uses Bangla digits, one decimal place at most and no grouping', () => {
		expect(num('bn', 1234.56)).toBe('১২৩৪.৬');
		expect(num('en', 1234.56)).toBe('1234.6');
	});
});

describe('hourLabel', () => {
	it('pads both parts', () => {
		expect(hourLabel('en', 5)).toBe('05:00');
		expect(hourLabel('bn', 5)).toBe('০৫:০০');
	});
});

describe('formatDhaka', () => {
	it('shows Dhaka time, whatever the visitor time zone', () => {
		expect(formatDhaka('en', '2026-12-28T18:30:00Z')).toBe('Tue 29 Dec, 00:30');
	});

	it('writes the whole date in Bangla', () => {
		const text = formatDhaka('bn', '2026-12-28T18:30:00Z');

		expect(text).toContain('২৯');
		expect(text).toContain('০০:৩০');
		expect(text).not.toMatch(/[A-Za-z0-9]/);
	});
});

describe('formatDhakaYear', () => {
	it('adds the year, using the Dhaka date', () => {
		expect(formatDhakaYear('en', '2026-12-31T18:30:00Z')).toBe('Fri 1 Jan 2027, 00:30');
	});

	it('writes the whole date in Bangla', () => {
		const text = formatDhakaYear('bn', '2026-12-31T18:30:00Z');

		expect(text).toContain('২০২৭');
		expect(text).not.toMatch(/[A-Za-z0-9]/);
	});
});
