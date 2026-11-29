# Warehouse Management System: UI

React + TypeScript frontend (Vite, MUI, TanStack Query) for the warehouse take-home. It talks to a Django REST Framework API.

- **UI repository:** https://github.com/Abhi15122/wms-ui (this one)
- **API repository:** https://github.com/Abhi15122/wms-api (backend setup is in its [README](https://github.com/Abhi15122/wms-api/blob/main/README.md))
- **Hosted UI and login page:** https://wmsui-one.vercel.app
- **Hosted API:** https://wms-api-p5rh.onrender.com (health check: `/health/`)

### Hosting

UI on Vercel (static Vite build, `VITE_API_BASE_URL` set to the API). API on a Render free web service (gunicorn, `DJANGO_DEBUG=0`, CORS limited to the UI origin). Database is a free Supabase Postgres reached through the session pooler (IPv4), set as `DATABASE_URL` on Render. Local runs use SQLite. The free Render service sleeps when idle, so the first request after a quiet period can take up to a minute. Supabase free projects pause after about a week of inactivity.
- Design decisions: [DESIGN.md](DESIGN.md). AI usage: [AI_USAGE.md](AI_USAGE.md).

## What it does

A 5x5 warehouse floor (columns A-E, rows 1-5, row 1 at the bottom). A1 is the transfer point, the other 24 cells are storage. Three roles:

| Role | Can do |
| --- | --- |
| Admin | Everything, plus create users, set passwords, change roles, remove access |
| Auditor | Read-only: map, pallet details, shuttle, dashboard (counts, 7-day chart, pallet table, activity) |
| Technician | Load and unload pallets, plus the read-only views |

Demo usernames: `demo_admin`, `demo_auditor`, `demo_technician`. Passwords are not in this repository.

## Runtimes

- Node.js 22 or 24 (developed on 24). `.nvmrc` says 22.
- Python 3.12 for the API.

## Run locally

Start the API first (see `wms-api/README.md`), then:

```powershell
npm install
npm start
```

`npm start` serves on `127.0.0.1:5173`. Set `HOST` and `PORT` to change that.

### Environment variables

| Variable | Used by | Meaning | Default |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`, `API_BASE_URL` | app and tests | API address. First one set wins | `http://127.0.0.1:8000` |
| `HOST`, `PORT` | dev server | Where the UI listens | `127.0.0.1`, `5173` |
| `UI_BASE_URL`, `BASE_URL` | tests | Where Playwright finds the UI | `http://127.0.0.1:5173` |
| `EVAL_ADMIN_*`, `EVAL_AUDITOR_*`, `EVAL_TECHNICIAN_*` (`USERNAME`, `PASSWORD`) | tests | Demo logins. Usernames default to `demo_<role>`. Passwords are required | none |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | tests | JSON report path | `test-results/results.json` |

See `.env.example`. Never commit real passwords.

## Tests

The Playwright suite drives the real UI against the real API and database. Start both servers, make sure the API was seeded with the same `EVAL_*` credentials, then:

```powershell
npx playwright install chromium   # once
npm test
```

Coverage (21 tests): login and navigation per role, access limits in the UI and at the API (403s), load and unload end to end, occupied cell, duplicate pallet number, form validation, stale unload (pallet swapped by another session), cross-session update within 5 seconds, dashboard numbers versus the map, admin user lifecycle (create, sign in, remove access), A1 not selectable, and a phone-sized run with no sideways scrolling.

Each test cleans up the pallets it creates (all start with `E2E-`), so the suite can be rerun on the same database.

**Recorded result (29 Nov 2026, local, Windows, Chromium, fresh SQLite seeded with `seed_demo`):** 21 passed, 0 failed, 0 skipped, about 46 s. Run twice back to back with the same result. Also run twice from fresh clones of the pushed commits (new virtualenv, `npm install`, fresh SQLite, `seed_demo`): 21 passed both times. Also run against the hosted deployment (Vercel UI, Render API, Supabase Postgres) on 30 Nov 2026: 21 passed, 0 failed, 0 skipped, about 5.4 minutes (slower because of network latency and free-tier wake-up). Install Chromium first with `npx playwright install chromium`.

`npm run build` type-checks and builds. `npm run lint` runs oxlint (warnings only, about Fast Refresh file layout).

## Known limitations

- Free-tier hosting may sleep when idle. The first request can take up to a minute, and the login page says so after 5 seconds.
- The map refreshes by polling every 3 seconds, not websockets.
- The login token is kept in `localStorage` and does not expire (see DESIGN.md).
- The Django unit tests ran on SQLite only. Postgres (the hosted database) was checked by migrating, seeding and confirming the shelf, pallet-number and quantity constraints reject bad data, and the Playwright suite passed against the hosted Postgres-backed API.
- The production bundle is one 1 MB chunk (310 kB gzipped). Not code-split.
- Pallets cannot be edited or moved between shelves. Fix a mistake by unloading and loading again.
