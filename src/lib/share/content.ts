import { LEVEL_SYMBOLS, levelFor } from '../advice';
import { DICTIONARIES, formatDhakaYear, num, type Lang } from '../i18n';
import type { Latest } from '../schemas';
import { SITE_URL } from '../site';
import { CATEGORY_INFO, verdictFor } from '../view';

export type CardContent = {
	title: string;
	date: string;
	aqi: string;
	category: string;
	colour: string;
	ink: string;
	pm25: string;
	verdict: string;
	advice: string;
	notes: string[];
	host: string;
};

// Always the general profile: a public post should not reveal a health condition.
const PROFILE = 'general';

export function cardContent(latest: Latest, lang: Lang): CardContent {
	const t = DICTIONARIES[lang];
	const { symbol, colour, ink } = CATEGORY_INFO[latest.category];
	// The image travels without the page's footer, so it carries its own credit.
	const [about, credit] =
		latest.source === 'OpenAQ'
			? [t.sourceOpenAq, t.openAqCredit + t.fullStop]
			: [t.sourceOpenMeteo, t.openMeteoCredit];
	return {
		title: t.title,
		date: `${formatDhakaYear(lang, latest.updatedAt)} ${t.dhakaTime}`,
		aqi: num(lang, latest.aqi),
		category: `${symbol} ${t.categories[latest.category]}`,
		colour,
		ink,
		pm25: `${num(lang, latest.pm25)} µg/m³ PM2.5`,
		verdict: `${LEVEL_SYMBOLS[levelFor(latest.category, PROFILE)]} ${verdictFor(latest.category, PROFILE, lang)}`,
		advice: t.advice[PROFILE][latest.category],
		notes: [about, `${t.dataLabel} ${latest.source} ${credit}`, t.indicative, t.disclaimer],
		host: new URL(SITE_URL).host
	};
}

export function cardFileName({ updatedAt }: Latest): string {
	// Dhaka is UTC+6 all year.
	const dhaka = new Date(Date.parse(updatedAt) + 6 * 60 * 60 * 1000).toISOString();
	return `dhaka-air-${dhaka.slice(0, 16).replace('T', '-').replace(':', '')}.png`;
}
