# Warehouse Management System: UI

React + TypeScript frontend (Vite, MUI, TanStack Query) for the warehouse take-home. It talks to a Django REST Framework API.

- **UI repository:** this one. **API repository:** `wms-api` (see its `README.md` for backend setup). _Repo URLs: to be filled in at submission._
- **Hosted UI / API / login page:** _to be filled in at submission._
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

**Recorded result (29 Nov 2026, local, Windows, Chromium, fresh SQLite seeded with `seed_demo`):** 21 passed, 0 failed, 0 skipped, about 46 s. Run twice back to back with the same result. Not yet run against the hosted deployment.

`npm run build` type-checks and builds. `npm run lint` runs oxlint (warnings only, about Fast Refresh file layout).

## Known limitations

- Free-tier hosting may sleep when idle. The first request can take up to a minute, and the login page says so after 5 seconds.
- The map refreshes by polling every 3 seconds, not websockets.
- The login token is kept in `localStorage` and does not expire (see DESIGN.md).
- The API is only tested against SQLite so far. Postgres support is configured but not yet exercised.
- The production bundle is one 1 MB chunk (310 kB gzipped). Not code-split.
- Pallets cannot be edited or moved between shelves. Fix a mistake by unloading and loading again.
