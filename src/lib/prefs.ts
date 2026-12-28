import { PROFILES, type Profile } from './advice';
import { LANGS, type Lang } from './i18n';

export type Prefs = { lang: Lang; profile: Profile };
const KEY = 'dap-prefs';

// Storage is passed as a getter because even reading `localStorage` can throw when it is blocked.
export function loadPrefs(storage: () => Storage, browserLang: string): Prefs {
	let saved: Partial<Prefs> | null = null;
	try {
		saved = JSON.parse(storage().getItem(KEY) ?? 'null') as Partial<Prefs> | null;
	} catch {
		// Unreadable preferences are the same as none.
	}
	return {
		lang: LANGS.find((l) => l === saved?.lang) ?? (browserLang.startsWith('bn') ? 'bn' : 'en'),
		profile: PROFILES.find((p) => p === saved?.profile) ?? 'general'
	};
}

export function savePrefs(storage: () => Storage, prefs: Prefs): void {
	try {
		storage().setItem(KEY, JSON.stringify(prefs));
	} catch {
		// The choice still applies for this visit.
	}
}
