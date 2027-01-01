# Dhaka Air Planner

A free, bilingual web app that shows Dhaka's air quality by hour and suggests the best times to go outside, with advice for different health profiles.

> Status: ready to deploy. Work is tracked in [PROGRESS.md](./PROGRESS.md). Full requirements are in [SPEC.md](./SPEC.md).

## Stack

SvelteKit (Svelte 5) - TypeScript - Tailwind CSS - Apache ECharts - Zod - Vitest - static hosting (Cloudflare Pages) - GitHub Actions for scheduled data updates

## Getting started

```bash
npm install
cp .env.example .env     # add OPENAQ_API_KEY / ANTHROPIC_API_KEY when you build the pipeline
npm run dev
```

## Scripts

| Command            | What it does                         |
| ------------------ | ------------------------------------ |
| `npm run dev`      | Start the dev server                 |
| `npm test`         | Run unit tests                       |
| `npm run check`    | svelte-check and TypeScript          |
| `npm run lint`     | Prettier and ESLint                  |
| `npm run build`    | Static build into `build/`           |
| `npm run test:e2e` | Browser tests in Chrome; build first |

## How it works

Every 2 hours a GitHub Actions job fetches readings, cleans them, computes AQI, trends and a 7x24 heatmap, generates short advice text, and commits JSON to `static/data/`. Cloudflare Pages deploys each commit. The site is fully static, so hosting costs nothing.

## Deployment

1. Add `OPENAQ_API_KEY` and `ANTHROPIC_API_KEY` as Actions secrets. Without them the job uses Open-Meteo and skips the AI advice.
2. In Cloudflare, create a Pages project from this repository: production branch `main`, build command `npm run build`, output directory `build`. The Node version comes from `.node-version`.
3. Turn off preview deployments. The free plan has 500 builds a month and the data job uses about 360.
4. In the project's custom domains, add `air.salmanrahman.com`. Cloudflare creates the DNS record if it manages the domain in the same account.
5. Run the "Update air data" workflow by hand and check that its commit starts a Cloudflare build.

A scheduled run fails, and GitHub emails you, in three cases:

- **OpenAQ could not be used:** the site shows Open-Meteo's modelled data until a later run succeeds.
- **The AI advice was rejected or failed:** the new air data is published with the rule-based advice only.
- **No source worked:** the previous data stays in place and the page warns once it is over 6 hours old.

## Data and attribution

Air-quality data from public sources (see SPEC.md section 4). Show attribution in the footer. Advice is general guidance, not medical advice.

## Working with Claude Code

`CLAUDE.md` holds project rules and `SPEC.md` the requirements. Start with `claude`, then: _"Read SPEC.md. Do M1: test which data source has usable Dhaka data, then stop."_

## License

MIT
