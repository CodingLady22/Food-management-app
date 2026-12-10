Read @AGENTS.md first — it is the single source of truth for this project.

---

# Memory — Feature 05 (Items API)

Last updated: 2026-12-10

## What was built

- Branch `feature/05-items-api`, two commits (`feat(items)…`, then `fix(items)…` from the `/code-review`), PR opened from it. Feature 05 is ticked in `context/progress-tracker.md`, which holds the full decision log, review outcome and "Carry-overs for feature 06".
- Server: `utils/dates.ts` (all date math: `daysLeft`, `isExpiringSoon`, `parseIsoDay`, `dateRuleIssues`, `sameDay`), `schemas/items.schemas.ts`, `services/items.service.ts`, `controllers/items.controller.ts`, `routes/items.routes.ts` (mounted at `/api/items`, all behind `requireAuth`). `Item` model dates are now `Date | null` with `null` defaults. Shared `types/api.ts` has `ItemDto`, `ItemRequest`, `ItemsResponse` etc., byte-identical on both sides.
- Endpoints: `GET /api/items` (`{ items, expiringSoonCount }`), `GET /api/items/expiring`, `POST /api/items`, `POST /api/items/bulk` (body `{ items: [...] }`, 1–50, all-or-nothing, `source: 'ai'`), `PUT /api/items/:id` (full body), `DELETE /api/items/:id`.
- 83 server tests (dates, schemas, ownership helpers); build, typecheck and `npm audit` clean.

## Decisions made

- **Expiry is required:** a `YYYY-MM-DD` date or explicit `null` ("No expiry date"); a missing key or `""` is a 400. `null` → `daysLeft: null`, never expiring. Purchase date is optional.
- **Expiry must be tomorrow or later** (an item expiring today should be used up, not stored). Supersedes the build plan's "expiry ≥ today".
- **Purchase date ≤ today + 1 day (UTC)**, expiry not before purchase. On PUT, date rules apply only to dates that changed; the cross-date error is reported on the field the user edited. There is no expired-item lock: expired items are freely editable and deletable.
- `daysLeft` = whole UTC days to expiry; expired = `<= 0`; expiring soon = `1–7`. Dates travel as `YYYY-MM-DD` strings.
- `user` and `source` are server-set (schemas strip them). Malformed id, missing id and another user's item all return the same `404 Item not found`.
- **Deliberate exception to code-standards:** update uses `findOne({ _id, user })` + `save()` (it needs the stored dates), not `findOneAndUpdate`. Approved minor points: duplicate `ItemSource` type, no bulk transaction, no pagination, PUT validates body before id.
- Standing rules still hold: branching rule (on `main` cut `feature/NN-short-name`; on any other branch ask first), Feature 03/04 decisions (server-side sessions, `isDemo` from the server, `networkMode: "always"`, full page load on logout).

## Problems solved

- The API dev server on :3000 was already running as `tsx watch`, so code changes reload without a restart; check `GET /api/health` before launching another.
- Ownership/legacy-date checks: `Types.ObjectId.isValid` accepts any 12-character string, so `parseObjectId` requires exactly 24 hex characters. `sameDay` treats `undefined` like `null`.
- Verifying an expired item: the API refuses to create one, so age it in the DB with a throwaway `tsx --env-file-if-exists=../.env` script (deleted afterwards), then clean up the test users. Never read `.env`.
- Be careful that a curl case fails for the intended reason: a first "expiry before purchase" case passed for the wrong reason and was redone.

## Current state

- Works: all Items endpoints verified with curl against real Atlas (two users, ownership, date boundaries, bulk, expired-item edits); 83 tests pass; build and typecheck clean; `npm audit` 0.
- Atlas holds only Guest and `foodLover`, zero items. Keep both users. `config/.env` and `notes.txt` stay unread, uncommitted.
- Not done: Dashboard UI (no client code consumes the Items API yet), Recipes and Notes APIs, all AI code, Gemini SDK, cron. Still unproven from earlier: the 11000 duplicate-key mapping on signup.

## Next session starts with

Check the Feature 05 PR (CI, review) is merged, then cut `feature/06-dashboard-ui` from updated `main` and run `architect`. Read "Carry-overs for feature 06" in the tracker: a "No expiry date" checkbox that disables the date input and sends `expiry: null`; `FreshnessPill` `null` → neutral "No expiry", `0` and below → expired, 1–7 → warning; a global 401 handler that sets the `me` cache to `null`; always send `expiry` explicitly (a missing key is a 400); show `fields[]` messages under the named field (`purchaseDate` or `expiry`); invalidate the items and expiring query keys after every mutation; PUT is a full replace.

## Open questions

- Gemini: `gemini-3.5-flash-lite` is confirmed free for this key. Verify the call shape (Interactions API vs `generateContent`) against the installed `@google/genai` types at the start of feature 07 (`library-docs.md` marks it provisional).
- Real Google Fonts rendering was not verified in the test browser.
