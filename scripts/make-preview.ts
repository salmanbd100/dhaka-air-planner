// Makes the picture that social sites show for a pasted link. Run by hand after changing the name,
// the tagline or the colours: npx tsx scripts/make-preview.ts
import { chromium } from '@playwright/test';
import { AQI_CATEGORIES } from '../src/lib/aqi';
import { en } from '../src/lib/i18n/en';
import { PREVIEW_PATH, SITE_URL } from '../src/lib/site';
import { CATEGORY_INFO } from '../src/lib/view';

const scale = AQI_CATEGORIES.map((category) => {
	const { symbol, colour, ink } = CATEGORY_INFO[category];
	return `<li style="background:${colour};color:${ink}">${symbol}</li>`;
}).join('');

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<!doctype html>
<style>
	body { margin: 0; height: 630px; display: flex; flex-direction: column; font-family: system-ui, sans-serif; color: #18181b; background: #fff }
	main { flex: 1; padding: 90px 80px 0 }
	h1 { margin: 0; font-size: 92px; letter-spacing: -2px }
	p { margin: 28px 0 0; font-size: 42px; line-height: 1.35; color: #52525b }
	.host { font-size: 34px; font-weight: 600; color: #18181b }
	ul { display: flex; margin: 0; padding: 0; list-style: none }
	li { flex: 1; height: 130px; display: grid; place-items: center; font-size: 48px }
</style>
<main><h1>${en.title}</h1><p>${en.tagline}</p><p class="host">${new URL(SITE_URL).host}</p></main>
<ul>${scale}</ul>`);
await page.screenshot({ path: `static${PREVIEW_PATH}` });
await browser.close();
