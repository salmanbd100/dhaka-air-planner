# M7: Scheduled data and deployment

## Intent

Put the site at `air.salmanrahman.com` with data that refreshes itself, at no hosting cost (SPEC.md sections 5 and 11).

## Goals

- New data every 2 hours with nobody involved, and a failed run that the owner hears about.
- Each data commit reaches the live site without a further step.

Non-goals: a staging site, alerts beyond GitHub's own email. Anti-goals: a deploy that breaks installed copies of the app, or keys outside GitHub Actions secrets.

## Behaviour

- `update-data.yml` runs at minute 23 of every second hour. GitHub delays or drops jobs at busy times, mostly at the start of the hour.
- The pipeline accepts readings up to 3 hours old, so the page shows data up to about 5 hours old before the next run. The 3-hour cron in SPEC.md would reach 6 hours and trigger the outdated banner.
- That is up to 12 AI calls a day and about 360 builds a month. The free Cloudflare plan allows 500, so hourly runs (about 720) do not fit.
- Runs never overlap. Each starts from the newest commit and rebases before it pushes.
- A missing file answers 404. Without a `404.html`, Cloudflare Pages answers 200 with the home page.

## Approaches

1. **Cloudflare Pages connected to the repository (chosen).** No token to store, and the build runs on each push to `main`.
2. Deploy from Actions with Wrangler. Tests could gate the deploy, but it needs a Cloudflare token in GitHub.
3. Workers static assets. Cloudflare suggests it for new projects, but it needs its own config and adds nothing for a static site.

## Notes

- No `_headers` file in `static/`: SvelteKit would list it as an app file, Pages does not serve it, and the service worker would then never install.
- The documentation does not say whether a push made with `GITHUB_TOKEN` starts a Cloudflare build. Check on the first run; if not, call a Pages deploy hook from the workflow.
