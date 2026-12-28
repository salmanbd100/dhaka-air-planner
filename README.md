# Dhaka Air Planner

A free, bilingual web app that shows Dhaka's air quality by hour and suggests the best times to go outside, with advice for different health profiles.

> Status: bootstrapped. Feature work is tracked in [PROGRESS.md](./PROGRESS.md). Full requirements are in [SPEC.md](./SPEC.md).

## Stack

SvelteKit (Svelte 5) - TypeScript - Tailwind CSS - Apache ECharts - Zod - Vitest - static hosting (Cloudflare Pages) - GitHub Actions for scheduled data updates

## Getting started

```bash
npm install
cp .env.example .env     # add OPENAQ_API_KEY / ANTHROPIC_API_KEY when you build the pipeline
npm run dev
```

## Scripts

| Command            | What it does                        |
| ------------------ | ----------------------------------- |
| `npm run dev`      | Start the dev server                |
| `npm test`         | Run unit tests                      |
| `npm run check`    | svelte-check and TypeScript         |
| `npm run lint`     | Prettier and ESLint                 |
| `npm run build`    | Static build into `build/`          |
| `npm run test:e2e` | Offline test in Chrome; build first |

## How it works

A scheduled GitHub Actions job fetches readings, cleans them, computes AQI, trends and a 7x24 heatmap, generates short advice text, and writes JSON into `static/data/`. The site is fully static, so hosting costs nothing.

## Data and attribution

Air-quality data from public sources (see SPEC.md section 4). Show attribution in the footer. Advice is general guidance, not medical advice.

## Working with Claude Code

`CLAUDE.md` holds project rules and `SPEC.md` the requirements. Start with `claude`, then: _"Read SPEC.md. Do M1: test which data source has usable Dhaka data, then stop."_

## License

MIT
