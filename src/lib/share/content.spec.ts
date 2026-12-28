import { describe, expect, it } from 'vitest';
import { AQI_CATEGORIES } from '../aqi';
import { DICTIONARIES, LANGS } from '../i18n';
import type { Latest } from '../schemas';
import { cardContent, cardFileName } from './content';

const latest: Latest = {
	updatedAt: '2026-12-28T09:00:00.000Z',
	station: 'Dhaka',
	pm25: 83.8,
	aqi: 171,
	category: 'unhealthy',
	source: 'Open-Meteo'
};

describe('cardContent', () => {
	it('describes the reading', () => {
		expect(cardContent(latest, 'en')).toMatchObject({
			title: 'Dhaka Air Planner',
			date: 'Mon 28 Dec 2026, 15:00 Dhaka time',
			aqi: '171',
			category: '◆ Unhealthy',
			pm25: '83.8 µg/m³ PM2.5',
			verdict: '! Take care',
			advice: 'Limit exercise outdoors and consider a well-fitted mask.',
			host: 'air.salmanrahman.com'
		});
	});

	it('uses Bangla text and digits', () => {
		const card = cardContent(latest, 'bn');

		expect(card.aqi).toBe('১৭১');
		expect(card.pm25).toContain('৮৩.৮');
		expect(card.date).toContain('২০২৬');
	});

	it.each(LANGS.flatMap((lang) => AQI_CATEGORIES.map((category) => ({ lang, category }))))(
		'gives the general advice for $category in $lang',
		({ lang, category }) => {
			expect(cardContent({ ...latest, category }, lang).advice).toBe(
				DICTIONARIES[lang].advice.general[category]
			);
		}
	);

	it('says that Open-Meteo values are modelled, with the licence', () => {
		const notes = cardContent(latest, 'en').notes.join(' ');

		expect(notes).toMatch(/modelled/);
		expect(notes).toMatch(/Open-Meteo \(CAMS model data, CC BY 4\.0\)/);
		expect(notes).not.toMatch(/OpenAQ/);
	});

	it('credits the low-cost sensors behind OpenAQ values, with the licence', () => {
		const notes = cardContent({ ...latest, source: 'OpenAQ' }, 'en').notes.join(' ');

		expect(notes).toMatch(/low-cost sensors/);
		expect(notes).toMatch(/OpenAQ \(AirGradient sensors; CC BY 4\.0/);
		expect(notes).not.toMatch(/Open-Meteo/);
	});

	it.each(LANGS)('keeps the indicative note and the disclaimer in %s', (lang) => {
		const { notes } = cardContent(latest, lang);

		expect(notes).toContain(DICTIONARIES[lang].indicative);
		expect(notes).toContain(DICTIONARIES[lang].disclaimer);
	});
});

describe('cardFileName', () => {
	it('uses the Dhaka date and time', () => {
		expect(cardFileName({ ...latest, updatedAt: '2026-12-28T19:00:00.000Z' })).toBe(
			'dhaka-air-2026-12-29-0100.png'
		);
	});
});
