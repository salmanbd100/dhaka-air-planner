# Dhaka Air Planner

Free, bilingual (Bangla/English) static web app showing Dhaka air quality, a best-time heatmap and plain-language advice. Full requirements: @SPEC.md. Progress log: @PROGRESS.md.

## Stack

SvelteKit 3 + Svelte 5 (runes mode), TypeScript, Tailwind CSS v4, Apache ECharts, Zod, Vitest, `@sveltejs/adapter-static`. Data comes from a scheduled GitHub Actions job that writes static JSON to `static/data/`. No server, target cost $0. Hosting: Cloudflare Pages.

## Commands

- `npm run dev` dev server
- `npm test` unit tests (Vitest)
- `npm run check` svelte-check + TypeScript
- `npm run lint` / `npm run format` (Prettier + ESLint)
- `npm run build` static build into `build/`
- `npm run test:e2e` browser tests in the installed Chrome (Playwright); needs a build first

## Layout

- `scripts/update-data.ts` data pipeline run by the cron workflow (run with `npx tsx`)
- `src/lib/providers/` swappable air-quality data providers (`AirProvider` interface, SPEC.md section 4)
- `src/lib/i18n/` EN/BN dictionaries
- `src/routes/` pages; the site is fully prerendered (`prerender = true`)
- `static/data/*.json` generated data, validated with Zod before writing

## Rules

- Work one milestone at a time (SPEC.md section 13). Stop after each for review. Add tests with every feature.
- Step 1 (M1) is to verify which data source actually has recent Dhaka data (OpenAQ v3 or Open-Meteo) before building on it.
- Use Svelte 5 runes (`$state`, `$derived`, `$props`), not legacy stores or `export let`.
- Validate all pipeline output with Zod. If validation fails keep the previous JSON and fail the workflow.
- AQI conversion needs unit tests at every breakpoint boundary. Use the current official EPA table and cite its source in a code comment.
- Colour is never the only signal. Charts need a text summary and a data-table fallback.
- API keys only in GitHub Actions secrets or `.env`; never in the client bundle. Do not add trackers.
- Advice is general guidance, never medical advice; keep the disclaimer visible.
- Before finishing a milestone run: `npm run lint && npm run check && npm test && npm run build && npm run test:e2e`.
- Update PROGRESS.md at the end of each session.
