import { describe, expect, it } from 'vitest';
import { loadPrefs, savePrefs } from './prefs';

const memory = (value: string | null = null) => {
	const items = new Map<string, string>(value === null ? [] : [['dap-prefs', value]]);
	const storage = {
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, v: string) => void items.set(key, v)
	} as Storage;
	return () => storage;
};
const blocked = (): Storage => {
	throw new Error('SecurityError');
};

describe('loadPrefs', () => {
	it.each([
		['bn-BD', 'bn'],
		['bn', 'bn'],
		['en-GB', 'en'],
		['fr', 'en']
	])('starts from the browser language %s', (browser, lang) => {
		expect(loadPrefs(memory(), browser)).toEqual({ lang, profile: 'general' });
	});

	it('returns what was saved', () => {
		const storage = memory();
		savePrefs(storage, { lang: 'bn', profile: 'asthma' });

		expect(loadPrefs(storage, 'en')).toEqual({ lang: 'bn', profile: 'asthma' });
	});

	it.each(['not json', 'null', '{"lang":"fr","profile":"toString"}'])(
		'falls back to defaults for %s',
		(value) => {
			expect(loadPrefs(memory(value), 'en')).toEqual({ lang: 'en', profile: 'general' });
		}
	);

	it('works when storage is blocked', () => {
		expect(loadPrefs(blocked, 'bn')).toEqual({ lang: 'bn', profile: 'general' });
		expect(() => savePrefs(blocked, { lang: 'en', profile: 'child' })).not.toThrow();
	});
});
