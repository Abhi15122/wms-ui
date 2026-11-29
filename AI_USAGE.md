# AI usage

## Tools

Claude Code (Anthropic) in the Claude desktop app, with Sonnet 5.5 and Opus 5.5 models. No other AI tools.

## What AI did

- Read the brief and drafted the plan (requirements trace, data model, API contract, validation table, test plan). I reviewed it and made decisions on the open questions: what "barcode" means, deactivate versus delete for removed users, whether admins can create admins, grid orientation (row 1 at the bottom), and the UI library.
- Wrote the Django API, the React UI, the Playwright suite and these documents.
- Installed Python 3.12 on my machine at my request.

## How the output was checked

- The API has 38 Django tests (constraints, role matrix, every error path, history values computed by hand, seed idempotence). They pass.
- The Playwright suite (21 tests) runs against the real UI, API and database. It passed twice in a row on the same database.
- Two simultaneous load requests into the same empty shelf were fired at the running API: one got 201 and one got 409.
- `npm run build` (type-check) passes.

## Problems the checks found and how they were fixed

- Password rule errors were reported as a general error instead of against the `password` field. A test caught it. Fixed in the serializers.
- On a 375 px screen the top bar overflowed sideways because the username chip and Log out button did not fit. The mobile test caught it. The chip now shows only the role on small screens.
- A Playwright test failed because the modal details panel hid the map from the accessibility tree. The test now closes the panel first. This was a test bug, not an app bug.
- The first plan used separate history tables. It was simplified so one pallet row is one stay, and the chart is computed from the same rows as the map.

## Remaining uncertainty

- The Django unit tests ran on SQLite only. Postgres was verified for migrations, seeding and the database constraints, and the Playwright suite passed against the hosted deployment (21 of 21, run by me from my own machine).
- I intend to read through every part of the code before any interview. Items I should be able to explain without AI: the partial unique constraints, the unload safety check (`pallet_id`), the token flow, the history query, and the polling and cache invalidation in `hooks.ts`.
