import { bn } from './bn';
import { en, type Dictionary } from './en';

export const LANGS = ['en', 'bn'] as const;
export type Lang = (typeof LANGS)[number];
export type { Dictionary };
export const DICTIONARIES: Record<Lang, Dictionary> = { en, bn };

const LOCALES: Record<Lang, string> = { en: 'en-GB', bn: 'bn-BD' };

const byLang = <T>(make: (locale: string) => T): Record<Lang, T> => ({
	en: make(LOCALES.en),
	bn: make(LOCALES.bn)
});

const numbers = byLang(
	(locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1, useGrouping: false })
);
const twoDigits = byLang(
	(locale) => new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false })
);
const dhaka = byLang(
	(locale) =>
		new Intl.DateTimeFormat(locale, {
			timeZone: 'Asia/Dhaka',
			weekday: 'short',
			day: 'numeric',
			year: 'numeric',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23'
		})
);

export const num = (lang: Lang, value: number) => numbers[lang].format(value);
export const hourLabel = (lang: Lang, hour: number) =>
	`${twoDigits[lang].format(hour)}:${twoDigits[lang].format(0)}`;

const dhakaParts = (lang: Lang, ts: string) =>
	Object.fromEntries(dhaka[lang].formatToParts(new Date(ts)).map((p) => [p.type, p.value]));

export function formatDhaka(lang: Lang, ts: string): string {
	const part = dhakaParts(lang, ts);
	return `${part.weekday} ${part.day} ${part.month}, ${part.hour}:${part.minute}`;
}

/** For text that outlives the page, such as a shared image. */
export function formatDhakaYear(lang: Lang, ts: string): string {
	const part = dhakaParts(lang, ts);
	return `${part.weekday} ${part.day} ${part.month} ${part.year}, ${part.hour}:${part.minute}`;
}
