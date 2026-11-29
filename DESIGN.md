# Design

## Interpretation of the brief

A small warehouse app: a 5x5 grid where A1 is the dock (transfer point) and 24 cells are shelves holding one pallet each. A technician loads a pallet (it is palletised at A1 and shuttled to a shelf) or unloads one (it returns to A1 and leaves stock). Operations are instant. The shuttle is a read-only database row.

Choices where the brief is silent:

- **Barcode** is the product's scanned barcode. It is required, format-checked (4-64 letters, digits, hyphens) and **not unique**, because two pallets of one product share a barcode. **Pallet number** is the unique pallet identifier. If the barcode was meant to identify the pallet, the only change is one extra unique constraint.
- **Quantity** is a whole number from 1 to 1,000,000.
- **Remove access** deactivates a user. Their name stays on the pallets they handled, and access can be restored.
- Admins cannot create or edit other admins through the app. This keeps at least one admin.
- Row 1 is drawn at the bottom (floor plan). `ROWS_TOP_TO_BOTTOM` in `WarehouseGrid.tsx` flips it.

## Architecture

```
Browser (React + TS, TanStack Query polling)  --JSON, Token header-->  Django REST Framework  -->  SQLite / Postgres
```

API layers: a **view** checks the role and calls a **serializer** (parses and validates raw input: trims, upper-cases, type checks) and then a **service** (business rules, trusts clean input). One exception handler turns every failure into `{"error": {"code", "message", "fields"}}`. The UI branches on `code`.

## Data model

- `accounts.User`: Django user plus `role` (ADMIN, AUDITOR, TECHNICIAN, CHECK constraint). `is_active=false` means access removed.
- `stock.Location`: 25 fixed rows (A1..E5), created by a data migration. `kind` is TRANSFER (A1) or STORAGE.
- `stock.Pallet`: **one row is one stay**: `loaded_at/by`, then `unloaded_at/by` when it leaves. In stock means `unloaded_at IS NULL`.
- `shuttle.Shuttle`: identifier, status, battery percentage.

Why a stay, not a separate movement log or snapshot table: current stock, the audit trail and the 7-day chart all come from the same rows, so they cannot disagree.

Database constraints (they hold even if application code is wrong or two requests race):

- one active pallet per location (partial unique on `location` where `unloaded_at IS NULL`)
- one active pallet per pallet number (same idea)
- `quantity > 0`
- `unloaded_at >= loaded_at`
- `unloaded_at` and `unloaded_by` are set together or both empty

## Permissions

| Endpoint | Technician | Auditor | Admin |
| --- | --- | --- | --- |
| Map, pallet detail, shuttle, `me` | yes | yes | yes |
| Load, unload | yes | no | yes |
| Dashboard, pallet list and history | no | yes | yes |
| Users | no | no | yes |

Enforced by three permission classes on the API. The UI hides what a role cannot use, but the API is the real gate (tested: the suite calls the API directly with the wrong role and expects 403). Roles are re-read on every request, and the UI re-checks `me` every 30 seconds, so a role change or removed access takes effect while someone is signed in. Changing a role, resetting a password or removing access also deletes that user's token.

## Authentication

Token auth (`Authorization: Token ...`). The hosted UI and API are on different domains, and a header token avoids cross-site cookie and CSRF problems. Trade-offs: the token sits in `localStorage` (readable by script if the page had an XSS hole), has no expiry, and one token per user means logging out signs out every device. Login failures use one message for wrong password, unknown user and removed user, and login is rate limited (60 per minute per client).

## Concurrency and failure handling

| Case | Handling |
| --- | --- |
| Two loads into one shelf at once | The partial unique constraint lets one win. The other gets 409 `LOCATION_OCCUPIED` naming the holder. Verified live: two simultaneous requests gave 201 and 409 |
| Duplicate pallet number | 409 `DUPLICATE_PALLET_NUMBER`, says where it is. A retry after a lost response shows "already stored at B2" and creates nothing |
| Load into A1 or an unknown cell | 400 |
| Unload of an empty shelf | 409 `LOCATION_EMPTY` |
| Unload where the pallet changed since the user looked | Unload sends the pallet id the user confirmed. Mismatch gives 409 `PALLET_CHANGED` and nothing is removed |
| Bad quantity, barcode, blank fields | UI validates first, server validates again (400 with per-field messages) |
| Double click on submit | Button disabled while pending, and the DB constraint is the backstop |
| Warehouse full | Load button disabled with "Warehouse full" |
| API unreachable | Banner with last known state and time, polling keeps retrying |
| Removed or demoted while signed in | Next request gives 401/403. The UI signs the user out or refreshes the role |
| Admin account edits | Admin accounts cannot be changed through the API (`ADMIN_PROTECTED`). An admin can change their own password |

Concurrency on SQLite relies on its single-writer locking plus the constraints. On Postgres the constraints alone decide, with no explicit row locks.

## Dashboard history

The value for a day is the number of occupied storage locations at **23:59:59 Asia/Kolkata** that day. Free is 24 minus occupied. **Today's value is the live count**, so the last bar always equals the map. A pallet loaded and unloaded within one day never shows in that day's end-of-day value. This is the trade-off for a definition that is easy to state and check by hand.

Sample history comes from `seed_demo`: a fixed schedule of 14 pallet stays expressed as "days ago", so the same command on a fresh database gives the same shape (9 pallets in stock now, varying counts across the week). Seeded rows are marked `is_seed`. Real loads and unloads become history automatically because history is computed from the same rows.

## Seed and reproducibility

`python manage.py seed_demo` is idempotent. It creates or updates the three demo users from `EVAL_*` variables (resets their password, role and active flag, touches nobody else), creates the shuttle if missing, and inserts sample pallets only if no seeded pallets exist. It never deletes anything. There is no destructive reset command.

## Testing approach

- API: Django tests for constraints, the full role matrix (every endpoint, every role, anonymous), each error code, password rules, history values worked out by hand, query count on the map, seed idempotence. 38 tests.
- UI: Playwright end to end (21 tests) against the real UI, API and database. See the README.

## Deferred or out of scope

Shuttle movement or battery simulation, editing or moving pallets, token expiry, audit log of admin actions, websockets, code-splitting the bundle, multiple warehouses or shuttles, running the Django unit tests against Postgres.
