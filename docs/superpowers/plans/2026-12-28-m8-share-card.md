# M8 Share Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Visitors can post today's air as an image, and pasted links show a picture.

**Architecture:** `src/lib/share/content.ts` turns a reading into text and is unit tested. `src/lib/share/draw.ts` puts that text on a canvas. `ShareButton.svelte` shares or saves the PNG. The link preview is a committed image plus tags in the prerendered page.

**Spec:** `docs/superpowers/specs/2026-12-28-m8-share-card-design.md`

## Global Constraints

- Card 1080 x 1080, preview 1200 x 630. No runtime dependency. Every new string in English and Bangla.
- The card always uses the General advice and is never offered for a reading over 6 hours old.

## Review Focus

- The page has been open for hours when the button is tapped: no card, and the outdated banner appears.
- The visitor closes the share menu: no error message.
- Sharing fails for another reason: a message, and the button works again.
- A double tap: one share, because a second call while the menu is open throws.
- The longest text, in Bangla: nothing overlaps or leaves the card.

### Task 1: Card text

- [x] `i18n.spec.ts`, then `formatDhakaYear(lang: Lang, ts: string): string` ("Mon 28 Dec 2026, 15:00").
- [x] `share/content.spec.ts`, then `cardContent(latest: Latest, lang: Lang): CardContent` and `cardFileName(latest: Latest): string`. The notes reuse the page's source, credit, indicative and disclaimer text.

### Task 2: Drawing and button

- [x] `share/draw.spec.ts`, then `wrap(text, maxWidth, measure): string[]` and `renderCard(content: CardContent): Promise<Blob>`. The advice shrinks until it fits between the verdict and the notes.
- [x] `ShareButton.svelte`, placed in `NowCard` through a `children` snippet. New strings: `shareImage`, `saveImage`, `shareGeneral`, `shareFailed`.

### Task 3: Link preview

- [x] `src/lib/site.ts`: `SITE_URL` and `PREVIEW_PATH`. `scripts/make-preview.ts` writes `static/preview.png`.
- [x] Open Graph and Twitter tags in `+page.svelte`. The service worker leaves `PREVIEW_PATH` out.

### Task 4: Checks

- [x] `tests/share.spec.ts`: save, share, closed menu, failure, old data, tags, offline store.
- [x] By eye: every category in both languages.
- [x] PROGRESS.md, SPEC.md milestone, README. Verify: `npm run lint && npm run check && npm test && npm run build && npm run test:e2e`.
