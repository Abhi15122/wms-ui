# AI usage

## Tools

Claude Code (Anthropic) in the Claude desktop app, with Sonnet 5.5 and Opus 5.5 models. No other AI tools.

## How the work was split

I directed the work step by step. The AI drafted and wrote the code, and I planned, decided, reviewed and verified it.

**What I did**

- Read the brief with the AI and asked it to explain the problem and the stack (Django, DRF, constraints) until I understood what was being asked.
- Reviewed the plan before any code was written and challenged parts of it. For example, I questioned why a barcode is needed when the pallet number already identifies a pallet, which changed the design: barcode became a required, non-unique product barcode, and the unique rules stayed on pallet number and shelf.
- Made the product decisions: remove access means deactivate (history is kept), admins cannot create admins, row 1 is drawn at the bottom, MUI as the UI library, and what "remove user access" should do.
- Chose and set up the deployment myself: the GitHub repos, the Supabase database, the Render API service and the Vercel site, the environment variables, and the three hosted passwords. Diagnosed a failed deploy with the AI (Supabase's direct host is IPv6-only, so Render needed the session pooler) and a CORS block (the API did not yet allow the Vercel origin).
- Tried the running app and ran the Playwright suite against the hosted site myself.

**What the AI did**

- Drafted the plan (requirements trace, data model, API contract, validation table, test plan) from the brief and my feedback.
- Wrote the Django API, the React UI, the Playwright suite and these documents, and ran the tests.
- Installed Python 3.12 on my machine at my request.

I did not write the code line by line. I have not yet studied every file in depth, and I am doing that now (see below).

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
- I am new to Python and Django. I understand the design and the behaviour (what the app does and why), but I have not yet read every file in depth. I am working through the code with the AI, from the basics up, before any interview. Items I should be able to explain without AI: the partial unique constraints, the unload safety check (`pallet_id`), the token flow, the history query, and the polling and cache invalidation in `hooks.ts`.
