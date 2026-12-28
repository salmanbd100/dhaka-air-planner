# M8: Share card

## Intent

Let people post today's air to social media as an image, and make pasted links look like a real site. Local sharing in Dhaka groups is how the site is meant to spread (SPEC.md section 14).

## Goals

- One tap from the current reading to an image ready to post, in the visitor's language.
- A pasted link shows a picture, a title and a description.

Non-goals: alerts, the "why is it bad today?" explainer, share counts, buttons for named social networks. Anti-goals: a card that passes old data off as current, a card that reveals someone's health profile, a new runtime dependency.

## Behaviour

### Card

- A button on the Now card makes a 1080 x 1080 PNG. If the device can share image files, it says "Share image" and opens the share menu. Otherwise it says "Save image" and downloads the file.
- The card shows, from top to bottom:
  - site title, then the reading's date with the year, and its Dhaka time
  - AQI, with the category's symbol, name and colour
  - PM2.5 in µg/m³
  - verdict and advice line
  - source credit, the "indicative" note, the disclaimer and `air.salmanrahman.com`
- It always uses the General advice, whatever profile is selected, because a post should not reveal a health condition. A short line under the button says so when another profile is selected.
- It leaves out the AI paragraph: it is long, and its Bangla is not reviewed yet.
- The credit names the source and its licence, because the image travels without the page's footer. Open-Meteo values are called modelled, and OpenAQ values are credited to low-cost sensors.
- The button is hidden when the reading is more than 6 hours old (`isStale`). It is checked again on tap, since a page can stay open.
- It works offline while the saved reading is under 6 hours old.
- Closing the share menu is not an error. If drawing or sharing fails, a message says so.

### Link preview

- One fixed 1200 x 630 PNG with the site's name, tagline and AQI colour scale. It has no reading, because social sites keep their own copy.
- Open Graph and Twitter card tags go in the prerendered page, in English, with absolute `https://air.salmanrahman.com` URLs.

## Approaches

1. **Card drawn in the browser, plus one fixed preview image (chosen).** It covers posting and pasting, always matches the page and works offline.
2. Browser card only. Less work, but pasted links have no picture.
3. Images made by the data job. Links could show today's numbers, but it commits up to 24 images a day, previews can show old numbers, and the job would need a browser or similar for Bangla text.

## Build notes

- `src/lib/share/content.ts` turns a reading and a language into the card's text. It is pure and unit tested. `src/lib/share/draw.ts` lays that out on a canvas, and `src/lib/components/ShareButton.svelte` handles sharing and saving.
- Text wraps by measured width, and the advice shrinks if needed, so the longest Bangla line fits.
- The canvas uses the device's fonts, as the page does.
- New text goes in `en.ts` and `bn.ts`. The date with a year needs its own formatter beside `formatDhaka`.
- The preview image comes from a script run by hand (`scripts/make-preview.ts`, using the installed Playwright and Chrome) and is committed.
- The service worker must leave the preview image out of the files it stores. It saves everything in `static/` outside `data/`, and visitors never need this one.

## Tests

- Unit: card text in both languages for each category and source; General advice whatever the profile; the year; line wrapping.
- Browser: saving gives a 1080 x 1080 PNG; sharing passes a PNG file (with the share function replaced by a test one); the button is hidden for old data; the preview tags are in the built HTML and the image is not in the offline store.
- By eye: every category in both languages, with the longest Bangla text.

## Release

The card and the tags print the live address, so M8 waits for the domain step in M7. The phone share menu and real link previews can only be checked on the live site. The owner reviews the new Bangla text.
