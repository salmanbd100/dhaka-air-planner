# M5: AI advice in the scheduled job

## Intent

A short, friendly paragraph per profile and language, written once per run so that visitors never cost anything (SPEC.md sections 3, 7, 8 and 10).

## Goals

- `advice.json` with a paragraph for each profile in English and Bangla.
- The rules stay in charge: the verdict and the rule-based line are always shown, and the AI paragraph sits below them, labelled as AI-written.
- A bad or missing paragraph never blocks fresh air data and never reaches the page.

Non-goals: calls from the browser, the cron schedule (M7). Anti-goals: medical claims, or text that contradicts the numbers beside it.

## Behaviour

- One call per run to Claude Haiku 5.5, with a token cap. No call when the saved advice already describes the current reading.
- Claude gets the reading, the 24-hour range, the heatmap summary, and each profile's verdict and rule-based line, already worded in both languages by the site's own dictionaries.
- Rejected before writing: anything that fails the schema, a number that was not in the input (in either script), English in the Bangla or the reverse, and words on a short medical blocklist.
- `advice.json` records the reading it describes. The page hides advice for any other reading.
- If the advice step fails, the new air data is still committed and the workflow still fails, so the owner is notified. Without an API key the step is skipped with a warning.

This departs from SPEC.md section 8 (keep the previous files), which would show old text beside new numbers.

## Approaches

1. **Haiku 5.5 (chosen by the owner).** About $0.40 a month at 8 runs a day. The task is short rephrasing and the output is checked. Its Bangla needs a review.
2. Sonnet 5.6, about $8 a month.
3. Opus 5.6, about $16 a month.

Costs are estimates from about 1,500 input and 3,000 output tokens a run.

## Known limits

- The checks do not catch a number written as a word, a wrong weekday, or a right number in the wrong role, except beside "µg/m³" or "AQI".
- Only the prompt stops a paragraph from sounding more relaxed than its verdict. The verdict is always shown above it.
- There are no retries: a failed request or a rejected reply fails that run's advice.
- Advice is matched on the latest reading. If a re-run revises only earlier hours, the text can quote the old 24-hour range.
