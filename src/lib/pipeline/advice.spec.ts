import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdviceText } from '../schemas';
import {
	ADVICE_MODEL,
	adviceFacts,
	checkAdvice,
	generateAdvice,
	updateAdvice,
	type AdviceClient
} from './advice';
import { buildData } from './build';

const data = buildData(
	[
		{ ts: '2026-12-28T07:00:00Z', pm25: 40 },
		{ ts: '2026-12-28T08:00:00Z', pm25: 83.8 }
	],
	'OpenAQ'
);

const same = (text: string) => ({ general: text, child: text, asthma: text, outdoor: text });
const text: AdviceText = {
	en: same('PM2.5 is 83.8 µg/m³ now, so keep exercise light.'),
	bn: same('এখন PM2.5 ৮৩.৮ µg/m³, তাই হালকা ব্যায়াম করুন।')
};
const withEn = (general: string): AdviceText => ({ ...text, en: { ...text.en, general } });
const withBn = (general: string): AdviceText => ({ ...text, bn: { ...text.bn, general } });

function fakeClient(reply: unknown) {
	const create = vi.fn().mockResolvedValue(reply);
	return { create, client: { messages: { create } } as unknown as AdviceClient };
}
const replyWith = (body: string, stop_reason = 'end_turn') => ({
	stop_reason,
	content: [
		{ type: 'thinking', thinking: '', signature: 'x' },
		{ type: 'text', text: body }
	]
});
const good = replyWith(JSON.stringify(text));

describe('adviceFacts', () => {
	it('gives the reading, the range and the verdict of each profile', () => {
		const facts = adviceFacts(data, 'en');

		expect(facts).toContain('83.8 µg/m³');
		expect(facts).toContain('PM2.5 ranged from 40 µg/m³');
		expect(facts).toContain('general: Take care.');
		expect(facts).toContain('child: Stay in.');
		expect(facts).toContain('outdoor: Protect yourself.');
	});

	it('is worded in Bangla, with Bangla digits', () => {
		expect(adviceFacts(data, 'bn')).toContain('৮৩.৮ µg/m³');
	});
});

describe('checkAdvice', () => {
	it('accepts numbers from the facts in either script', () => {
		expect(checkAdvice(text, data)).toEqual([]);
		expect(checkAdvice(withBn('এখন PM2.5 83.8 µg/m³।'), data)).toEqual([]);
	});

	it.each([
		['an invented number', withEn('PM2.5 is 84 µg/m³.'), 'en.general: number 84'],
		['an invented Bangla number', withBn('এখন PM2.5 ৮৪ µg/m³।'), 'bn.general: number 84'],
		['English in the Bangla', withBn('আজ stay ঘরে থাকুন।'), 'bn.general: wrong language'],
		['Bangla in the English', withEn('Stay ঘরে today.'), 'en.general: wrong language'],
		['English in place of Bangla', withBn('83.8'), 'bn.general: wrong language'],
		['a medical claim', withEn('Take a dose of medicine.'), 'en.general: medical wording'],
		['a Bangla medical claim', withBn('ওষুধ খান।'), 'bn.general: medical wording']
	])('rejects %s', (_name, advice, problem) => {
		expect(checkAdvice(advice, data)).toEqual([problem]);
	});

	it.each([
		['the Greek mu', withBn('এখন PM2.5 ৮৩.৮ \u03bcg/m³।')],
		['an unraised 3', withBn('এখন PM2.5 ৮৩.৮ µg/m3।')],
		['PM2.5 in Bangla digits', withBn('এখন PM২.৫ বেশি।')],
		['PM 2.5 with a space', withBn('এখন PM 2.5 বেশি।')],
		['"treat" in its everyday sense', withEn('Treat today as an indoor day.')],
		['a measured level in Bangla', withBn('দূষণের মাত্রা নির্ণয় করা হয়েছে।')],
		['the AQI', withEn('The AQI is 171, with PM2.5 at 83.8 µg/m³.')],
		['a time after PM2.5', withBn('PM2.5 ২৪ ঘণ্টার মধ্যে এখন বেশি।')]
	])('accepts %s', (_name, advice) => {
		expect(checkAdvice(advice, data)).toEqual([]);
	});

	it.each([
		['a known number as the PM2.5', withEn('It is 24 µg/m³ now.'), 'en.general: 24 µg/m³'],
		['a known number as the AQI', withEn('The AQI is 83.8.'), 'en.general: AQI 83.8'],
		['the same in Bangla', withBn('এখন ২৪ µg/m³।'), 'bn.general: 24 µg/m³']
	])('rejects %s', (_name, advice, problem) => {
		expect(checkAdvice(advice, data)).toEqual([problem]);
	});

	it('finds Bangla medical wording in any Unicode form', () => {
		expect(checkAdvice(withBn('ডোজ'.normalize('NFD')), data)).toEqual([
			'bn.general: medical wording'
		]);
		expect(checkAdvice(withBn('স্টের\u09dfেড'), data)).toEqual(['bn.general: medical wording']);
	});

	it('accepts every rule-based line, which the text is asked to rephrase', () => {
		for (const pm25 of [5, 20, 45, 80, 180, 300]) {
			const at = buildData([{ ts: '2026-12-28T08:00:00Z', pm25 }], 'OpenAQ');
			const lines = { en: same(adviceFacts(at, 'en')), bn: same(adviceFacts(at, 'bn')) };
			const problems = checkAdvice(lines, at).filter((p) => !p.endsWith('wrong language'));

			expect(problems).toEqual([]);
		}
	});
});

describe('generateAdvice', () => {
	it('makes one capped call and records the reading it describes', async () => {
		const { client, create } = fakeClient(good);

		const advice = await generateAdvice(data, client);

		expect(create).toHaveBeenCalledTimes(1);
		expect(create.mock.calls[0][0]).toMatchObject({ model: ADVICE_MODEL, max_tokens: 8000 });
		// The SDK would otherwise repeat a failed request.
		expect(create.mock.calls[0][1]).toMatchObject({ maxRetries: 0 });
		expect(advice).toMatchObject({
			...text,
			reading: { updatedAt: data.latest.updatedAt, pm25: 83.8, source: 'OpenAQ' }
		});
	});

	it('names the token cap when it cuts the reply off', async () => {
		const { client } = fakeClient(replyWith('{"en":{"general":"PM2', 'max_tokens'));

		await expect(generateAdvice(data, client)).rejects.toThrow('max_tokens');
	});

	it('names a refusal, which can come with no text', async () => {
		const { client } = fakeClient({ stop_reason: 'refusal', content: [] });

		await expect(generateAdvice(data, client)).rejects.toThrow('refusal');
	});

	it('fails when a check does', async () => {
		const { client } = fakeClient(replyWith(JSON.stringify(withEn('PM2.5 is 84 µg/m³.'))));

		await expect(generateAdvice(data, client)).rejects.toThrow('number 84');
	});

	it('fails when a paragraph is empty', async () => {
		const { client } = fakeClient(replyWith(JSON.stringify(withEn('  '))));

		await expect(generateAdvice(data, client)).rejects.toThrow();
	});
});

describe('updateAdvice', () => {
	let dir: string;
	beforeEach(async () => {
		dir = await mkdtemp(join(tmpdir(), 'advice-'));
	});
	afterEach(() => rm(dir, { recursive: true }));

	it('writes the file, then makes no second call for the same reading', async () => {
		const { client, create } = fakeClient(good);

		expect(await updateAdvice(dir, data, client)).toBe('written');
		expect(await updateAdvice(dir, data, client)).toBe('current');

		expect(create).toHaveBeenCalledTimes(1);
		expect(await readdir(dir)).toEqual(['advice.json']);
	});

	it('writes again when the reading is revised at the same time', async () => {
		const { client, create } = fakeClient(good);
		await updateAdvice(dir, data, client);
		const revised = { ...data, latest: { ...data.latest, pm25: 40 } };
		create.mockResolvedValue(
			replyWith(JSON.stringify({ en: same('PM2.5 is 40 now.'), bn: same('এখন ৪০।') }))
		);

		expect(await updateAdvice(dir, revised, client)).toBe('written');
	});

	it('replaces an unreadable file', async () => {
		await writeFile(join(dir, 'advice.json'), '{');

		expect(await updateAdvice(dir, data, fakeClient(good).client)).toBe('written');
	});

	it('keeps the previous file when the new advice is rejected', async () => {
		await writeFile(join(dir, 'advice.json'), '{"previous":true}');
		const { client } = fakeClient({ stop_reason: 'refusal', content: [] });

		await expect(updateAdvice(dir, data, client)).rejects.toThrow();

		expect(await readFile(join(dir, 'advice.json'), 'utf8')).toBe('{"previous":true}');
	});
});
