import { AQI_CATEGORIES, type AqiCategory } from './aqi';

// The ids match advice.json (SPEC.md section 8).
export const PROFILES = ['general', 'child', 'asthma', 'outdoor'] as const;
export type Profile = (typeof PROFILES)[number];
export type Level = 'ok' | 'care' | 'stay';

export const LEVEL_SYMBOLS: Record<Level, string> = { ok: '✓', care: '!', stay: '✕' };

export function levelFor(category: AqiCategory, profile: Profile): Level {
	// Everyone but the general profile moves up one category earlier (SPEC.md section 7).
	const rank = AQI_CATEGORIES.indexOf(category) + (profile === 'general' ? 0 : 1);
	return rank >= 4 ? 'stay' : rank === 3 ? 'care' : 'ok';
}
