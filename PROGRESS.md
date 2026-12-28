# Progress

Update this file at the end of every working session so a fresh Claude Code session can continue.

## Milestones (see SPEC.md for the full list)

- [x] Bootstrap: repo scaffolded, dependencies installed, CI, docs
- [x] M1 Data source and provider
  - [x] Open-Meteo verified (2026-12-28): hourly PM2.5 for the last 30 days, current to the hour
  - [x] `AirProvider` interface, Open-Meteo provider, fixture and tests
  - [x] OpenAQ v3 probe (2026-12-28): 60 PM2.5 locations within 25 km, about 40 reporting today
  - [x] Primary source chosen: OpenAQ
  - [x] Fixtures captured (`scripts/capture-openaq.ts`), OpenAQ provider and tests
- [ ] M2 Pipeline

## Decisions

- OpenAQ is primary. The reference monitor (AirNow) stopped on 2025-03-24, so current data comes from AirGradient low-cost sensors. Use the median across live sensors, and say "low-cost sensors" in the UI.

- The OpenAQ provider returns one reading per location per hour; M2 takes the median across locations.
- Locations with no listed licence are skipped. The rest are CC BY 4.0 or US Public Domain, so the footer must attribute them (M3).
- The OpenAQ limit is 60 requests a minute and a run uses one per location plus one. Call `fetchHistory` once per run and derive the latest value from it.
- Open-Meteo is the fallback. Its values are modelled (CAMS), so the UI must say so.
- Readings use UTC timestamps; convert to Dhaka time when building the heatmap (M2).

## Open questions

- Are the AirGradient values in OpenAQ humidity-corrected, and what licence do they carry?
