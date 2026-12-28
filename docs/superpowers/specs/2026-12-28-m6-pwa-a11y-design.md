# M6: Installable, offline and accessible

## Intent

People check the air on the move, often on a poor connection. The site should install like an app, still show the last reading with no network, and work for everyone (SPEC.md sections 3 and 9).

## Goals

- After one visit, the page and its last data open with no network.
- The page says when it is showing a saved copy.
- Lighthouse, on the local production build: Performance >= 90, Accessibility >= 95.
- The tables, buttons and loading state work with a keyboard and a screen reader.

Non-goals: push notifications, background sync, an install prompt of our own. Anti-goals: old numbers that look current, or a visitor stuck on an old version.

## Behaviour

- The app (page, scripts, icons) is stored on the first visit and served from that copy.
- `/data/*.json` comes from the network first. The saved copy is used if the network fails, takes over 4 seconds or returns something that is not JSON. Only valid JSON is saved, so a host's HTML fallback page cannot replace good data.
- Data is also stored when the worker installs, because the first visit's own requests happen before the worker is running.
- A saved copy brings a notice in both languages. The 6-hour warning stays. The page asks again when the connection returns, when it is resumed and every 10 minutes.
- A new version installs in the background and takes over once the old tabs are closed. It never replaces files under an open page.
- The version is a hash of the source without `static/data`. Otherwise each data commit (8 a day) would make every visitor store the whole app again.
- Icon: wind lines on a dark tile.

## Approaches

1. **Hand-written worker (chosen).** SvelteKit builds and registers `src/service-worker`. No new runtime dependency.
2. `@vite-pwa/sveltekit` or Workbox. More features, but another dependency for one page and four JSON files.

## Checks

- Lighthouse removed its PWA category in version 12, so installability is checked in Chrome.
- Playwright (new dev dependency) loads the page, stops the server and reloads.
- Lighthouse on the live site has to wait for M7.
