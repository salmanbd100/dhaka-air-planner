import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { describes, PROFILES } from '../advice';
import { DICTIONARIES, formatDhaka, LANGS, num, type Lang } from '../i18n';
import {
	adviceSchema,
	adviceTextSchema,
	type Advice,
	type AdviceText,
	type AirData
} from '../schemas';
import { heatmapSummary, seriesSummary, verdictFor } from '../view';
import { writeAdvice } from './write';

export const ADVICE_MODEL = 'claude-haiku-5-5';
// Caps the cost of a run. It covers thinking as well as the text, and Bangla takes many tokens.
const MAX_TOKENS = 8000;
const TIMEOUT_MS = 2 * 60 * 1000;

export type AdviceClient = { messages: Pick<Anthropic['messages'], 'create'> };

const SYSTEM = `You write the advice paragraphs of a public air quality page for Dhaka, Bangladesh.

You get the same facts in English and in Bangla, with a verdict and a rule-based line for each of four readers: general, child (a child or an older person), asthma, and outdoor (someone who works outdoors). The page shows that verdict and line directly above your paragraph.

For each reader, write one friendly paragraph of two or three short sentences in each language. Add what the line above does not say: how the current reading compares with the last 24 hours, or when the air is usually cleanest. Write natural, everyday Bangla rather than a word-for-word translation.

Rules:
- Agree with the reader's verdict. Never sound more relaxed than it is.
- Use only the facts given. Copy numbers, days and times exactly as written, without rounding, converting or working out new ones. Use Bangla digits in Bangla.
- The usual cleanest time is an average of past weeks, not a forecast. Do not say what the air will be like.
- Give general guidance only. Do not diagnose, name illnesses the facts do not mention, or mention medicine, doses, cures or treatment, even as a figure of speech. Do not name types of mask.
- Write plain text in British English and in Bangla. In Bangla, the only Latin letters allowed are PM2.5, AQI and µg/m³.`;

/** The site's own wording, so the model has nothing to work out and its numbers can be checked. */
export function adviceFacts({ latest, series, heatmap }: AirData, lang: Lang): string {
	const t = DICTIONARIES[lang];
	return [
		`${t.latest}: PM2.5 ${num(lang, latest.pm25)} µg/m³, AQI ${num(lang, latest.aqi)}, ${t.categories[latest.category]} (${formatDhaka(lang, latest.updatedAt)})`,
		`${t.range24h}: ${seriesSummary(series.h24, lang)}`,
		`${t.heatmapIntro} ${heatmapSummary(heatmap.cells, lang)}`,
		...PROFILES.map(
			(p) =>
				`${p}: ${verdictFor(latest.category, p, lang)}${t.fullStop} ${t.advice[p][latest.category]}`
		)
	].join('\n');
}

const NUMBER = String.raw`(\d+(?:\.\d+)?)`;
const LATIN = /[A-Za-z]/;
const BANGLA = /[\u0985-\u09b9]/;
// A backstop for the prompt, not a full filter. Inhalers and asthma plans are in our own advice.
const MEDICAL: Record<Lang, RegExp> = {
	en: /\b(diagnos\w*|treatments?|treat(s|ed|ing)? (your|the|an?|asthma|symptoms?)|cur(e|es|ed|ing)|prescri\w*|medicines?|medications?|dos(e|es|age)|antibiotics?|steroids?)\b/i,
	bn: /ওষুধ|ঔষধ|চিকিৎসা|রোগ নির্ণ|নিরাম|ডোজ|প্রেসক্রিপশন|স্টেরয়েড/
};

/** Evens out spellings that look alike, and drops "PM2.5" so that its digits are not a value. */
const plain = (text: string) =>
	text
		.normalize('NFC')
		.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - '০'.charCodeAt(0)))
		.replace(/PM\s?2\.5/g, '')
		// The micro sign and the Greek mu are different characters.
		.replace(/[\u00b5\u03bc]g\/m[³3]/g, 'µ');

const find = (text: string, pattern: string) =>
	[...text.matchAll(new RegExp(pattern, 'g'))].map((match) => Number(match[1]));
const readNumbers = (text: string) => ({
	all: find(text, NUMBER),
	pm25: find(text, `${NUMBER}\\s*µ`),
	aqi: find(text, `AQI\\s*(?:is\\s+|of\\s+)?${NUMBER}`)
});

/** Lists what is wrong with the text; an empty list means it can be published. */
export function checkAdvice(text: AdviceText, data: AirData): string[] {
	return LANGS.flatMap((lang) => {
		const known = readNumbers(plain(adviceFacts(data, lang)));
		return PROFILES.flatMap((profile) => {
			const paragraph = plain(text[lang][profile]);
			const words = paragraph.replaceAll('AQI', '');
			const found = readNumbers(paragraph);
			const misused = (kind: 'pm25' | 'aqi') =>
				found[kind].filter((n) => known.all.includes(n) && !known[kind].includes(n));
			const wrongLanguage =
				lang === 'en' ? BANGLA.test(words) : LATIN.test(words) || !BANGLA.test(words);
			return [
				...found.all.filter((n) => !known.all.includes(n)).map((n) => `number ${n}`),
				...misused('pm25').map((n) => `${n} µg/m³`),
				...misused('aqi').map((n) => `AQI ${n}`),
				...(wrongLanguage ? ['wrong language'] : []),
				...(MEDICAL[lang].test(paragraph) ? ['medical wording'] : [])
			].map((problem) => `${lang}.${profile}: ${problem}`);
		});
	});
}

export async function generateAdvice(data: AirData, client: AdviceClient): Promise<Advice> {
	const response = await client.messages.create(
		{
			model: ADVICE_MODEL,
			max_tokens: MAX_TOKENS,
			system: SYSTEM,
			messages: [
				{
					role: 'user',
					content: `English facts:\n${adviceFacts(data, 'en')}\n\nBangla facts:\n${adviceFacts(data, 'bn')}`
				}
			],
			output_config: { effort: 'low', format: zodOutputFormat(adviceTextSchema) }
		},
		// One request a run, so the cost is bounded (SPEC.md section 10).
		{ timeout: TIMEOUT_MS, maxRetries: 0 }
	);
	// Checked before parsing, because a cut-off reply is not valid JSON.
	if (response.stop_reason !== 'end_turn') {
		throw new Error(`No usable advice: the reply ended with ${response.stop_reason}`);
	}
	const reply = response.content.find((block) => block.type === 'text');
	const text = adviceTextSchema.parse(JSON.parse(reply?.text ?? 'null'));
	const problems = checkAdvice(text, data);
	if (problems.length) throw new Error(`Advice rejected: ${problems.join('; ')}`);

	const { updatedAt, pm25, source } = data.latest;
	return {
		...text,
		reading: { updatedAt, pm25, source },
		generatedAt: new Date().toISOString()
	};
}

async function readAdvice(dir: string): Promise<Advice | undefined> {
	try {
		return adviceSchema.parse(JSON.parse(await readFile(join(dir, 'advice.json'), 'utf8')));
	} catch {
		// A missing or unreadable file is replaced.
		return undefined;
	}
}

/** Makes at most one request, and none when the saved advice already describes this reading. */
export async function updateAdvice(
	dir: string,
	data: AirData,
	client: AdviceClient
): Promise<'written' | 'current'> {
	const saved = await readAdvice(dir);
	if (saved && describes(saved, data.latest)) return 'current';
	await writeAdvice(dir, await generateAdvice(data, client));
	return 'written';
}
