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
- [x] M2 Pipeline
  - [x] AQI (EPA May 2026 table), cleaning, median, series, heatmap, Zod schemas, source fallback
  - [x] Trial run on Open-Meteo (2026-12-28)
  - [x] Live run with OpenAQ (2026-12-28): 720 hours, current to the last few hours
- [x] M3 UI: Now card, outdated banner, trend chart, heatmap, table views, attribution (checked in the browser at desktop and 375 px, on Open-Meteo data)
- [x] M4 Profiles, rule-based advice and EN/BN toggle (design and plan in `docs/superpowers/`; checked in the browser, Bangla at 375 px)
  - [ ] Owner to review the Bangla wording (`src/lib/i18n/bn.ts`)
- [ ] M5 AI advice (done; awaiting the owner's Bangla review)
  - [x] Generator, checks, job, fallback and page (tried end to end against a local mock API, 2026-12-28)
  - [x] Live run (2026-12-28): passed every check. The text lists many figures; the owner chose to keep that wording
  - [ ] Owner to review the Bangla it writes
- [x] M6 PWA, offline and accessibility (design and plan in `docs/superpowers/`; merged)
  - [x] Service worker, saved-copy notice, manifest, icons, keyboard and screen-reader fixes, Playwright offline test
  - [x] Lighthouse 13.9 on the local build (2026-12-28, Open-Meteo data): Performance 95, Accessibility 100, SEO 100, Best practices 96 (the only fault is the 404 for `advice.json`, which the first scheduled run creates)
  - [ ] Owner to review the new Bangla line (`savedCopy`)
  - [ ] Install on a real phone and rerun Lighthouse on the live site (after M7)
- [ ] M7 Scheduled data and deployment (design and plan in `docs/superpowers/`; steps for the owner in README.md)
  - [x] Cron every 2 hours, no overlapping runs, rebase before push, 404 page, pinned Node, Dependabot
  - [ ] Owner: add the two Actions secrets, connect Cloudflare Pages, add the custom domain
  - [ ] First manual run: check that the data commit starts a Cloudflare build. If not, call a Pages deploy hook from the workflow
  - [ ] Add the link to the portfolio's Projects section
- [ ] M8 Share card (design and plan in `docs/superpowers/`; release after the M7 domain step, because the card and the link tags print the live address)
  - [x] Share or save today's reading as an image, in both languages; fixed link preview (tested in Chrome, every category checked by eye, 2026-12-28)
  - [ ] Owner to review the new Bangla lines (`shareImage`, `saveImage`, `shareGeneral`, `shareFailed`)
  - [ ] On the live site: the share menu on a real phone, and a pasted link on Facebook and LinkedIn

## Decisions

- OpenAQ is primary. The reference monitor (AirNow) stopped on 2025-03-24, so current data comes from AirGradient low-cost sensors. Use the median across live sensors (at least 3 per hour), and say "low-cost sensors" in the UI.
- The OpenAQ provider returns one reading per location per hour; the pipeline takes the median across locations.
- Locations with no listed licence are skipped. The rest are CC BY 4.0 or US Public Domain, so the footer must attribute them (M3).
- The OpenAQ limit is 60 requests a minute and a run uses one per location plus one. Call `fetchHistory` once per run and derive the latest value from it.
- Open-Meteo is the fallback. Its values are modelled (CAMS), so the UI must say so.
- Readings use UTC timestamps; the heatmap is in Dhaka time, day 0 is Sunday, and a cell needs 2 samples.
- A source is skipped if it fails, is empty or is over 3 hours old. If OpenAQ is skipped, the workflow commits the Open-Meteo data and still fails, so that an expired key or an outage is noticed.
- An OpenAQ request is tried twice. A sensor that still fails is left out; if over a quarter fail, OpenAQ is skipped.
- The newest hours are left out until half the usual number of sensors (over the last 24 hours) has reported.
- AQI is computed from hourly PM2.5 with the 24-hour table, so the UI must call it indicative (M3).
- The page fetches `/data/*.json` in the browser and validates it with the pipeline's schemas. ECharts loads on demand.
- The theme is light only.
- Text lives in `src/lib/i18n/` (`bn` is typed against `en`). Language and profile are saved in `localStorage` as `dap-prefs`; the prerendered HTML is English.
- Advice levels: the general profile takes care from Unhealthy and stays in from Very unhealthy; the other profiles move one category earlier. Charts keep the EPA categories.
- AI advice uses Claude Haiku 5.5 (the owner's choice, on cost): one call per run, none if the saved advice already describes the reading. The model is `ADVICE_MODEL` in `src/lib/pipeline/advice.ts`.
- The rule-based verdict and line always show; the AI paragraph is an extra below them. It is rejected if it has a number that was not in its input, the wrong language or medical wording.
- `advice.json` records its reading and the page hides it for any other. If only the advice fails, the workflow commits the new air data and still fails. This replaces "keep the previous files" (SPEC.md section 8) for advice.
- The service worker serves the app from its saved copy and data from the network first (4 second limit). It asks with `no-cache`: Chrome's HTTP cache otherwise answers offline and old data looks fresh.
- The app version is a hash that leaves out `static/data`, so data commits do not make visitors store the app again.
- A worker installs only if every file is right: some hosts answer 200 with a page for a missing file, and a bad copy would break the site until the next release.
- An open page refreshes when resumed, every 10 minutes and on reconnect. A failed refresh shows the notice.
- **The JSON format is a contract with older versions of the app.** A visitor can run the old version until their tabs close, so a breaking schema change (even a new `source` value) needs a new file name.
- Lighthouse no longer has a PWA category (SPEC.md section 9); installability is checked in Chrome.
- Data refreshes every 2 hours, not 3 (the owner's choice): readings can already be 3 hours old when collected, so 3-hour runs would reach the 6-hour warning. Hourly runs would exceed Cloudflare's 500 free builds a month.
- Do not add `_headers` or `_redirects` to `static/`: SvelteKit lists them as app files, Pages does not serve them, and the service worker would then never install.
- The share card always uses the General advice, so a post does not reveal a health condition. It is not offered for a reading over 6 hours old.
- The link preview has no reading, because social sites keep their own copy. After changing the name, tagline or colours, run `npx tsx scripts/make-preview.ts`. The service worker leaves the image out.

## Open questions

- How late do OpenAQ sensors report? Waiting for half of them could make the data over 3 hours old and skip OpenAQ too often. Check the first live runs.
- Are the AirGradient values in OpenAQ humidity-corrected, and should the pipeline correct them?
- Should the heatmap use a finer scale? By AQI category most Dhaka winter cells are the same red.
- CC BY 4.0 may need each station owner named, not only OpenAQ.
