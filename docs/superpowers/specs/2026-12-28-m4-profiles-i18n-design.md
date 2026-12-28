# M4: profiles, rule-based advice and EN/BN

## Intent

People should get advice that fits them, in Bangla or English (SPEC.md sections 3, 7 and 9).

## Goals

- A profile picker: General, Child or elderly, Asthma, Outdoor worker (ids `general`, `child`, `asthma`, `outdoor`, matching `advice.json`).
- A language toggle that changes all UI text, digits, dates and advice.
- Both choices saved in `localStorage`.

Non-goals: AI advice (M5), PWA (M6), per-language URLs. Anti-goal: advice that reads as medical advice.

## Advice rules

| Profile                  | Take care from                 | Stay in from   |
| ------------------------ | ------------------------------ | -------------- |
| General                  | Unhealthy                      | Very unhealthy |
| Child or elderly, Asthma | Unhealthy for sensitive groups | Unhealthy      |
| Outdoor worker           | Unhealthy for sensitive groups | Unhealthy      |

The top level for outdoor workers reads "mask, take breaks, shorten shifts" rather than "stay in". Each verdict has a symbol and words. Charts keep the EPA categories.

## Approaches

1. **One page with a toggle (chosen).** Typed dictionaries, state in the browser. Smallest change and what the spec asks for. The prerendered HTML is English.
2. Prerendered `/bn` pages. Better for search engines, but more routing.

## Other decisions

- Digits: `Intl.NumberFormat('bn-BD')`.
- Fonts: the device's Bangla fonts, no download.
- Default language: Bangla if the browser language is Bangla, else English.

## Left to the builder

Wording (the owner reviews the Bangla before launch) and component layout.
