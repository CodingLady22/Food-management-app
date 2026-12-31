# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next.

---

## Current Status

**Phase:** 3 — AI Features
**Last completed:** 07 Snap-to-Add API
**Next:** 08 Snap-to-Add UI (read its carry-overs under the 2026-12-28 decisions)

---

## Progress

### Phase 1 — Foundation

- [x] 01 Repo Restructure + Server Scaffold
- [x] 02 Models + Migration Decision
- [x] 03 Auth API
- [x] 04 React Scaffold + Auth UI

### Phase 2 — Inventory

- [x] 05 Items API
- [x] 06 Dashboard UI

### Phase 3 — AI Features

- [x] 07 Snap-to-Add API
- [ ] 08 Snap-to-Add UI
- [ ] 09 Fridge Chef API
- [ ] 10 Fridge Chef UI

### Phase 4 — Recipes

- [ ] 11 Recipes API
- [ ] 12 Recipes UI

### Phase 5 — Notes + Ship

- [ ] 13 Notes API + UI
- [ ] 14 Demo Hardening + Cron
- [ ] 15 Production Build + Deploy

---

## Decisions Made During Build

### 2026-11-09 — First-session repo audit (resolved by developer)

Audit of the v1 repo against `architecture.md`. Resolutions:

| # | Finding | Resolution |
|---|---------|-----------|
| 1 | No demo-user mechanism exists in the repo (no `demo`/`guest` anywhere on this branch; the old `'demo'` string-id hack lives on another branch/unpushed). | **Greenfield.** Build guest mode per the v2 plan: Guest is a normal User document, seeded by script (feature 02), logged in via `POST /api/auth/demo`. Do not hunt for the old hack. |
| 2 | Mongoose is 6.8.3 (plan: 8); callback-style code in `config/passport.js` and `controllers/auth.js`. | **Upgrade to Mongoose 8 in feature 01**; all callback-style code is rewritten to promises. |
| 3 | Existing data (String dates etc.). | **Fresh database, no migration.** |
| 4 | Ignore file is named `.gitIgnore` (wrong case; breaks on Linux/Render). | **Rename to `.gitignore` in feature 01.** |
| 5 | `NewItems.expiry` / `purchaseDate` are `String`, not `Date`. | Erased by the v2 `Item` model (Date types). |
| 6 | `require: true` typo (should be `required`) on Comment/Recipe/UploadedRecipe — validation never enforced. | Erased by the v2 model rewrite. |
| 7 | `source` field missing on Item and Recipe. | Added by the v2 models (feature 02). |
| 8 | `node-cron` 3.0.3 is installed but not in package.json and never imported; no cron job exists. | Greenfield in feature 14; add as a proper dependency then. |
| 9 | No Zod, sharp, express-rate-limit, the AI SDK in package.json (now @google/genai, see 2026-11-11); Tailwind is v3. | Added/upgraded by the features that need them. |
| 10 | Quote API has two timeouts in v1 (50000 ms and 5000 ms). | **Keep the 3s timeout** from the plan (bug #9, feature 11). |
| 11 | Session secret hardcoded `"keyboard cat"`; `dotenv.config()` runs after imports; no cookie flags / `trust proxy`. | Fixed by `config/env.ts` (Zod, required `SESSION_SECRET`) in feature 01 and session config in feature 03. |
| 12 | `middleware/multer.js` uses diskStorage with `fileFilter` on the storage (never runs), no size limit. | Replaced by `upload.ts` (memory storage, size + mime limits) in feature 07/11. |
| 13 | Skills are not in the repo (they live in the developer's global `~/.claude/skills/`); no MongoDB MCP connector configured. | Follow the loop manually (plan → build → self-review → tracker). Skills available as Claude Code skills in-session. |

**Secrets check (git history, all branches):** `config/.env` and `notes.txt` were **never committed**. `config/.env` is correctly ignored. `notes.txt` is untracked and lists plaintext test-account passwords — the developer will rotate the Mongo and Cloudinary credentials regardless as a precaution.

**Entry files:** `AGENTS.md` is the single source of truth. `CLAUDE.md` is a one-line pointer to it; per-session notes from the `remember` skill are saved to `CLAUDE.md` and restored from it.

---

### 2026-11-10 — Feature 01 decisions

- **v1 preserved by tag:** the final v1 code is tagged `v1-final` (local tag; push it if you want it on GitHub). All v1 files (EJS views, controllers, models, routes, middleware, public, server.js, Tailwind 3 config) were removed from the working tree — look them up with `git show v1-final:<path>`.
- **Env var names changed** to the v2 plan: `MONGODB_URI`, `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` (v1 used `CONNECTION_STRING_DB`, `CLOUD_NAME`, `API_KEY`, `API_SECRET`). The `.env` now lives at the **repo root** (see `.env.example`). The old untracked `config/.env` was left in place and is no longer read — delete it after rotating the credentials.
- **`DEMO_USER_ID` is optional for now** (validated as an ObjectId when present). It can't be required until the seed script (feature 02) has produced the Guest id; make it required in feature 14.
- **Env loading** uses Node's `--env-file-if-exists=../.env` (Node ≥ 20.6) instead of the `dotenv` package, so `dotenv` is not a dependency.
- **`client/` is a minimal Vite + React 18 + TS placeholder** (just enough for `npm run dev`/`build`). Tailwind v4, React Router and TanStack Query are installed in feature 04.
- **Workspaces:** root `package.json` uses npm workspaces (`server`, `client`); scripts `dev` (concurrently), `build`, `start`.
- **No `app.ts`/`index.ts` split:** `server/src/index.ts` builds the app and starts it, as in architecture.md.
- **Verification environment:** the old Atlas cluster in v1's `.env` no longer resolves (DNS `ENOTFOUND`), so boot/health were verified against a throwaway in-memory MongoDB. The server exited cleanly with a logged error on the failed connection.

### 2026-11-11 — AI provider switched from Anthropic to Google Gemini

Developer decision: use Google Gemini instead of Anthropic while testing, to rely on free tiers.

- **Env:** `ANTHROPIC_API_KEY` → `GEMINI_API_KEY` (required); new optional `GEMINI_MODEL` (default `gemini-3.8-flash`, **unverified as free-tier** — confirm in AI Studio and override in `.env`).
- **Code/docs renamed:** `ai/anthropic.ts` → `ai/gemini.ts`; `@anthropic-ai/sdk` → `@google/genai`; "tool-forced structured output" → "schema-constrained JSON output + Zod". Updated in AGENTS.md, architecture.md, build-plan.md, code-standards.md, library-docs.md, `env.ts`, `.env.example`. No SDK is installed yet (first needed in feature 07).
- **Provisional SDK pattern:** the live Google docs now show the Interactions API (`client.interactions.create`) with `gemini-3.8-flash`, which differs from the `generateContent` style I know. `library-docs.md` marks the call shape as provisional — **verify against the installed `@google/genai` types and live docs at the start of feature 07.** The docs I could fetch gave no free-tier quota numbers; quotas are per project and have been cut before, so check AI Studio.
- **Node ≥ 22** now required (`@google/genai` 3.x engine requirement); root `engines` updated.
- **Privacy caveat:** on Gemini's free tier, submitted content may be used to improve Google's products. Grocery/fridge photos are low-sensitivity, but demo-mode/landing copy should not claim otherwise. Revisit before public launch (paid tier changes data handling).
- **Rate limits:** our own limiter (10/hr per session, 5/hr demo) stays; Google 429s must map to a friendly typed error.
- **Unchanged:** "AI never writes to the DB", Zod validation of every AI response, sharp resize, memory-only uploads, token-usage logging.

### 2026-11-12 — Feature 02 decisions

- **Database name:** `MONGODB_URI` now ends in `/intellipantry` (it had no db name, so Mongoose was using the default `test` database). Any new environment's URI must include the db name.
- **Zod upgraded 3 → 4** (`^4.6.7`) to clear a high-severity advisory (memory exhaustion on oversized constrained collections, fixed in 4.6.6). Done now while only `env.ts`, `errorHandler.ts` and the seed script use Zod. Verified: typecheck, build, boot with `.env`, `/api/health` 200, JSON 404, and the missing-vars exit path. `npm audit` reports 0 vulnerabilities. Zod 4 error text differs from v3 (e.g. "Invalid input: expected string, received undefined").
- **Models:** `User`, `Item`, `Recipe`, `Note` in `server/src/models/`, exported types are `type` aliases (code-standards), all with `timestamps: true` and `index: true` on `user`; extra compound index `{ user: 1, expiry: 1 }` on Item. Enums: Item `source` `manual|ai`, Recipe `source` `user|fridge-chef`.
- **User:** `bcryptjs` v3 (pure JS, ships its own types, no `@types`), cost 12, hash only when `password` is modified. `password` is `select: false` and stripped in `toJSON`, so login must query with `.select('+password')` before `comparePassword`. `email` is trimmed + lowercased; `userName` is trimmed. Both are unique.
- **Seed script:** `server/src/scripts/seedDemoUser.ts` (inside `src` so `tsc` covers it), run with `npm run seed:demo -w server`. Needs only `MONGODB_URI`. Finds the Guest by email `guest@intellipantry.app`, creates it if missing with a random throwaway password (never stored or printed, so nobody can log in as Guest except through `POST /api/auth/demo`), and logs `DEMO_USER_ID=<id>`. Verified against Atlas: run twice, same id, exactly 1 Guest document. The Guest now exists in the `intellipantry` database; the developer pastes the printed id into `.env` as `DEMO_USER_ID`.
- **Workflow rule added to AGENTS.md:** on `main`, create `feature/NN-short-name` before building; on any other branch, ask whether it is the accepted branch for the feature before proceeding.
- **Review (skill) outcome:** no Critical issues. Fixed: `console.*` → `utils/logger.ts`, `interface` → `type`, explicit return types on the `pre('save')` hook and `toJSON` transform. Skipped for now: unit tests for the models (no test setup yet — add them when a test runner is introduced).

#### Carry-overs for feature 03

- **Cap `password` at 72 bytes in the signup Zod schema** (bcryptjs ignores everything after 72 bytes). Measure bytes, not characters (`new TextEncoder().encode(p).length <= 72`), and keep the ≥ 8 minimum. Apply the same cap to the login schema.
- Login must load the user with `.select('+password')`; the default query returns no hash.
- If `autoIndex` is ever turned off for production, run `syncIndexes()` once so the unique `email`/`userName` indexes and the `user` indexes exist.

### 2026-11-12 — Feature 03 decisions

- **Sessions:** express-session + connect-mongo (reuses Mongoose's connection, so the app is built inside `start()` after `connectDB()`), 7-day lifetime with `rolling: true`, `saveUninitialized: false`, cookie `connect.sid` (`httpOnly`, `sameSite: lax`, `secure` in production). Passport stores only the user id and reloads the user per request; `req.user` is `PublicUser` (never the hash). Passport regenerates the session on login (no fixation); logout destroys the session and clears the cookie.
- **Routes** (`/api/auth`): `signup` (201, logs in immediately), `login`, `logout`, `demo`, `me` (behind the new reusable `requireAuth`). Success responses are `{ user: PublicUser }`; logout returns `{ ok: true }`.
- **Validation:** signup = userName 2–30, email format (trimmed + lowercased), password ≥ 8 and ≤ 72 **bytes**, confirm must match. **Login validates presence only** (strength rules belong on signup), so this supersedes the carry-over that said to cap login too.
- **Login failures are indistinguishable:** unknown email and wrong password return the same 401 message, and a dummy bcrypt compare equalises timing. Signup does say which of email/username is taken (accepted account-enumeration trade-off).
- **Duplicates:** promise-based existence checks (v1 bug #3; email and case-insensitive username queried separately, see the `/code-review` outcome below) with the unique-index error (11000) mapped to 409 as the race backstop.
- **Brute-force limiters** (`middleware/rateLimiters.ts`): login per IP+email 5 failed/15 min, login per IP 30 failed/15 min (both `skipSuccessfulRequests`), signup 10/hr per IP, demo 30/hr per IP. 429 returns `{ error }` with `RateLimit` headers. The per-IP login limiter runs before `validateBody` (so malformed bodies are throttled); the per-email one runs after it so its key uses the normalised email. **`app.set('trust proxy', 1)`** (one hop, Render) so `req.ip` is the real client. **The in-memory limiter store assumes a SINGLE server instance and resets on restart — if the app is ever scaled out, swap in a shared (Mongo-backed) store.** Feature 07 adds the AI limiters to the same file.
- **Demo login is by email, decoupled from `DEMO_USER_ID`:** `findDemoUser()` in `auth.service.ts` looks up `guest@intellipantry.app`. The email/username constants moved to `config/demo.ts`, shared with the seed script. If the Guest is missing, `POST /api/auth/demo` returns 503.
- **Shared types:** `PublicUser`, `SignupRequest`, `LoginRequest`, `AuthResponse` added to `types/api.ts`, with the client copy updated in the same change.
- **Verified against real Atlas** (curl): signup → me → logout → me 401 → login → demo; duplicate email/username 409; identical 401s; 72-byte cap 400; lockout on the 6th failed attempt with other emails unaffected; `Secure` cookie behind `X-Forwarded-Proto: https` in production; the seed script re-run after the import change (same Guest id). Test users and sessions were deleted afterwards. `npm audit` = 0.
- **Review outcome:** no Critical/Important issues. Fixed: why-comments on the four `as` casts, auth types moved into shared `api.ts`. Still open: there are no automated tests (no runner yet).
- **`/code-review` outcome (8 findings; 4 fixed, 4 rejected):**
  - **Reserved Guest identity:** the signup schema rejects the email `guest@intellipantry.app` (after trim + lowercase) and the username `Guest` (case-insensitive, after trim) with 400. Without this, someone could register that identity before `seed:demo` ran, and the seed and demo login would then treat their account as the Guest.
  - **Case-insensitive usernames:** the `userName` unique index is now `userName_ci_unique` (collation `{ locale: 'en', strength: 2 }`, exported as `USERNAME_COLLATION` from `models/User.ts`), replacing the case-sensitive `userName_1`. `createUser` checks email and username with two separate `exists()` queries, because a single `$or` with the collation would turn the email branch into a collection scan. **`syncIndexes()` was run once against Atlas** (only Guest existed) and dropped the old index. A fresh database gets the right index from `autoIndex`; any existing database still holding the old `userName_1` needs `syncIndexes()` once.
  - **Login limiter order:** `loginPerIpLimiter` now runs before `validateBody`, so malformed login bodies are throttled too (the per-email limiter stays after validation because it needs the normalised email).
  - **bcrypt cost:** `BCRYPT_COST` is exported from `models/User.ts`; the timing-equaliser hash is computed lazily at that cost on first use.
  - **Rejected:** the `ip:email` key collision (emails can't contain `:`), the logout cookie options and CSRF claims (`Lax` doesn't send cookies on cross-site POSTs, and the routes accept JSON only with no CORS), demo/login over an existing session (same reasoning), and hand-copied shared types (the documented convention in code-standards; a CI diff check would be a later addition).
- **Re-verified after the fixes (curl, real Atlas):** reserved email (including upper-case and padded variants) and usernames `Guest`/`guest`/`GUEST`/` guest ` → 400; `f03case…` and `F03CASE…` against an existing `F03Case…` → 409; duplicate email 409; the login/me/logout/demo flow and the identical 401s still pass; 28 malformed login bodies → 400 then 429 from the 29th, with demo unaffected. **Race test:** five rounds of two concurrent signups for the same username in different cases produced exactly one created account per round (each round's loser got a 409). That shows the end result is correct, but it can't show whether the pre-check or the unique index rejected the loser, so the 11000 mapping itself is still not independently proven. The seed was re-run (same Guest id) and `npm audit` = 0. All test users and sessions were deleted.
- **`v1-final` tag** is already on GitHub (the local and remote tags point to the same commit), so there is nothing to push.

#### Carry-overs for feature 04 and 14

- **Feature 04:** the client's `AuthContext` loads from `GET /api/auth/me` (401 = logged out); `fetch` must send `credentials: 'same-origin'` (Vite dev proxy → same-origin cookies). Show the field-level `fields[]` from 400 responses and the `{ error }` message from 401/409/429.
- **Feature 14:** the nightly cron must find the Guest with `findDemoUser()` (the same lookup as the demo login), not by `DEMO_USER_ID`; then decide whether `DEMO_USER_ID` is still needed. The demo AI limiter (5/hr) should identify the demo user via `req.user` rather than a hardcoded id.
- If the app ever runs on more than one instance: shared rate-limit store (see above).

### 2026-11-13 — Testing decision: Vitest on the server (branch `chore/vitest-server`)

Developer decision: add Vitest now, but **do not chase coverage**. Test only security-critical pure logic, as it is built:

- Zod schemas (reserved Guest identity, 72-byte password cap, password rules) — **backfilled for feature 03** in `schemas/auth.schemas.test.ts` (16 tests).
- Ownership-filter helpers — when feature 05 adds them.
- `daysLeft` math — feature 05 (including the expired = `<= 0` fix).
- AI output validation (Zod schemas for extracted items / recipe suggestions) — feature 07 onwards.
- No database or network in unit tests. No client tests for now.

Setup: `vitest` 5 in `server` devDependencies; `npm test` (`vitest run`) and `npm run test:watch` in `server`; `server/vitest.config.ts` includes `src/**/*.test.ts`. `tsconfig.json` excludes tests so they never reach `dist`; `typecheck` now uses `tsconfig.test.json` so tests are still type-checked. CI runs `npm test -w server` after typecheck and build. This closes the "no test runner" open item from features 02 and 03 (model tests are still skipped by choice).

**Gemini call shape:** confirmed — verify against the installed SDK at the start of feature 07, no action before then.

### 2026-11-28 — Feature 04 decisions

- **`isDemo` on `PublicUser`:** set server-side (`isDemoEmail()` in `config/demo.ts`, unit-tested). The client never hardcodes the Guest email. Both `types/api.ts` copies changed together.
- **Auth state is the `me` query**, wrapped by `AuthContext`. Only a 401 means logged out. A failed background refetch keeps the signed-in user; with no known answer, an error shows Retry.
- **Route guards:** `ProtectedRoute` redirects to `/login` only when unauthenticated. `GuestOnlyRoute` sends signed-in users from `/`, `/login`, `/signup` to `/dashboard` (it also performs the post-login/signup/demo redirect). If the session check itself fails, the public pages still render.
- **Logout is a full page load to `/`** (`window.location.replace`), for all users. The first, in-app version was broken: the guards redirected back to `/dashboard`, and `queryClient.clear()` detached `AuthContext` from the cache, so the UI stayed signed in after the server had logged out. The reload also drops all cached user data. A failed logout shows an error toast.
- **Navbar routes** `/fridge-chef`, `/recipes`, `/notes` (and `/dashboard`) are placeholder pages until their features.
- **Forms** use client-side Zod mirroring the server schemas (minus the reserved Guest rules, which only the server knows). 400 `fields[]` show inline; other errors show as a form banner.
- **Tokens:** `shadow-card` added to `ui-tokens.md` as a canonical token.
- **Font loading left as is** (decision): Plus Jakarta Sans is loaded with `@import` in `index.css`, as `ui-rules.md` says. It can delay first render on a slow connection (seen on a weak network: the font request took about 5s). If it matters later, move it to `<link>` tags with preconnect in `index.html` and update `ui-rules.md`.
- **No client test runner** (per the Vitest decision). Feature 04 was verified with a throwaway headless-Edge script (`playwright-core`, kept outside the repo): redirects both ways, signup/login/logout, all three demo buttons, 400/401/409/429 messages, Retry on a faked 500, and no horizontal scroll at 375px. Google Fonts were blocked in that run.

#### `/code-review` outcome (2026-12-08): 9 findings, all fixed, one commit each

1. **Demo banner:** "Create a free account" was redirected straight back to `/dashboard`. It now ends the demo session and opens `/signup` (`useLogout("/signup")`).
2. **Failed session check:** a refetch reset the query to pending, which unmounted public pages (wiping typed input) and hid "Retrying…". `AuthContext` stays in `error` while `errorUpdateCount > 0` and there is no data.
3. **Login race:** a late 401 from an older `me` request could undo a login. `me` requests are now cancelled before the new user is stored.
4. **Offline:** TanStack's default paused requests, leaving buttons stuck and sending them later. `networkMode: "always"` for queries and mutations. **Keep this in mind for feature 05+ mutations: offline now means an immediate error, with no queueing.**
5. Mobile nav no longer clips link focus rings.
6. Profile dropdown: Escape returns focus to the trigger; it closes when focus leaves or the route changes.
7. `apiFetch` rejects a 2xx that is not JSON with a typed error.
8. Landing sample inventory stacks into cards below 768px.
9. `NavItems` moved to its own file.

Findings 1–8 were each reproduced with a failing browser check before the fix and pass after it (9 is a file move). Full run after the fixes: 30 checklist checks and 9 finding checks pass, 17 server tests pass.

**Dependency:** Mongoose 8.24.8 → 8.24.13 (lockfile only) for two new high-severity advisories (GHSA-25v4-hrwm-qj9f, GHSA-xfcm-rmv3-crmq) that would have failed the CI audit step. The app used neither affected option. Reviewed at low effort: no findings.

#### Carry-overs for feature 05

- **401 from data requests:** if any request returns 401 (expired session), the client should flip to logged out immediately (e.g. a global query/mutation error handler that sets the `me` cache to `null`). Today it is only noticed at the next `me` refetch.
- `FreshnessPill` takes `daysLeft`; compute it on the server.

### 2026-12-10 — Feature 05 decisions (branch `feature/05-items-api`)

These **supersede** the build-plan wording for feature 05 where they differ.

- **Expiry is required: a `YYYY-MM-DD` date or an explicit `null` ("No expiry date").** A missing key or an empty string is a 400 `Choose an expiry date or 'No expiry date'`. Same rule for single create, bulk and PUT. `null` → `daysLeft: null`, never expiring, never expired. `purchaseDate` stays optional (missing or `null` = not recorded).
- **Expiry must be tomorrow or later** (`daysLeft >= 1`). This replaces the build plan's "expiry ≥ today": an item expiring today should be used up, not stored, so today and past dates are a 400. Valid-to-save and not-expired are the same condition.
- **Purchase date ≤ today + 1 day (UTC)** — the one day of slack covers timezone offsets. Expiry ≥ purchase date. On create this last rule can never fire (expiry ≥ tomorrow ≥ latest allowed purchase); it matters on update.
- **No expired-item lock** (dropped from the plan). Expired items can be edited or deleted freely. On PUT, **date rules apply only to date fields that changed**; an unchanged date sent back is ignored, so editing an expired item's quantity never trips over its old expiry. Changing the expiry to another past date is still a 400. If either date changed, expiry ≥ purchase is checked against the other stored value.
- **`daysLeft`** = whole UTC calendar days from today to expiry, computed only in `utils/dates.ts`. Expired = `<= 0` (the v1 fix). **Expiring soon** = `0 < daysLeft <= 7`, shared by `GET /items/expiring` (a Mongo range on the stored UTC-midnight expiry) and `expiringSoonCount` (the same helper over the full list).
- **API shape:** dates are `YYYY-MM-DD` strings both ways, stored as UTC midnight. `GET /api/items` → `{ items, expiringSoonCount }`, soonest expiry first, no-expiry items last, no pagination. `GET /api/items/expiring` → `{ items }`. Create/update → `{ item }`. **Bulk body is `{ items: [...] }`** (max 50, min 1), not a bare array, and returns `{ items }`; it validates every row first and a failure is a 400 whose `fields[].field` names the row, e.g. `items.1.expiry`. Delete → `{ ok: true }`. PUT takes the full editable body (same shape as create).
- **`source` and `user` are server-set.** Single create = `manual`, bulk = `ai`. The schemas strip any `user` or `source` the client sends.
- **Ownership:** a malformed id, a nonexistent id and another user's item all return the same `404 Item not found`. `parseObjectId` requires exactly 24 hex characters (`Types.ObjectId.isValid` accepts any 12-character string). Update loads with `findOne({ _id, user })` and then `save()` (it needs the stored dates to detect changes); delete uses `findOneAndDelete({ _id, user })`. **The `findOne` + `save()` update is a deliberate exception to `code-standards.md` (which says `findOneAndUpdate`)**, approved by the developer: the update must compare stored dates with the submitted ones, so it needs the document first. It is still ownership-filtered, and no endpoint can change `user`.
- **Verified (curl, real Atlas, two throwaway users, deleted afterwards):** create/list/expiring/bulk/update/delete, every date boundary, missing/empty/null expiry, all-or-nothing bulk (nothing saved after a bad row), client-sent `source`/`user` stripped, user B got 404 on PUT/DELETE of A's item and an empty list, malformed ids → 404, an expired item (aged directly in the DB) editable with its date unchanged, rejected when changed to another past date, and fixed by a new expiry. 81 server tests pass, build and typecheck clean, `npm audit` 0.
- **"Expiry before purchase" on update, verified live:** an item aged to expiry = today, then PUT with the expiry unchanged and purchase date = tomorrow (valid via the 1-day slack) → 400 with only `Purchase date cannot be after the expiry date`, attached to the **`purchaseDate`** field; the same body with the purchase date unchanged → 200; purchase = today + 2 → both the purchase rule and the cross rule reported, both on `purchaseDate`. (The first attempt at this case was badly designed and passed for the wrong reason, so it was redone.)
- **Where the cross-date error lands (`/code-review` fix):** the "expiry vs purchase" error is reported on the field the user edited. Only the purchase date changed → `purchaseDate` ("Purchase date cannot be after the expiry date"); otherwise (expiry changed, or both) → `expiry` ("Expiry date cannot be before the purchase date"). Feature 06's form should show each message under the field named in `fields[]`. Also fixed: update change-detection (`sameDay`, now in `utils/dates.ts`) treats an `undefined` stored date like `null`, so a document without the date fields never counts as changed.
- **`/code-review` outcome (4 nits: 2 fixed, 2 left):** fixed the cross-date field and the `undefined` date handling. Left on purpose: the list is sorted in JS with no limit (pagination was already declined), and PUT validates the body before the id (status doesn't depend on whether the id exists, so it is not an existence leak).
- **Review outcome:** no Critical/Important issues; four minor points approved by the developer and left as is: bulk body `{ items: [...] }`; PUT takes the full body; `ItemSource` is defined in both the model and `types/api.ts` (the client copy can't import the model); no transaction on bulk (all-or-nothing is enforced by validating every row before the single `insertMany`; a database failure mid-insert could in theory leave a partial write); no pagination on `GET /api/items`.

#### Carry-overs for feature 06

- **Add/edit form:** an "No expiry date" checkbox that disables the date input and sends `expiry: null`; with the box unticked and no date chosen, show the API's message, don't silently send null. Purchase date is optional.
- **`FreshnessPill`:** `daysLeft === null` → neutral "No expiry"; `<= 0` → expired; `1–7` → warning. The server never returns an item expiring today, but an item created yesterday reads `0` today, so `0` must render as expired.
- **401 from data requests** (moved from 05, since there is no client data request until 06): a global query/mutation error handler flips the `me` cache to `null`.
- **Mutations:** `networkMode: "always"` is already set (offline = immediate error). Invalidate the items and expiring query keys after every mutation. Show `fields[]` errors on the form; for edits, send the full body (PUT is a full replace).
- The form should send `expiry` explicitly in every request, because a missing key is a 400.

### 2026-12-28 — Feature 06 decisions (branch `feature/06-dashboard-ui`)

- **Scope:** `/dashboard` (three quick cards, Add/Edit form, Pantry Inventory table) and `/dashboard/expiring`. Snap to Add is a disabled button with a "Coming soon" hint (wired in 08); Fridge Chef and My Notes cards link to their placeholders.
- **Date rules stay on the server.** The client only checks name, quantity > 0 and "a date or No expiry date". Server `fields[]` messages show under the named field (`purchaseDate` or `expiry`). No `min` on the date inputs (local date vs UTC days would disagree near midnight).
- **Unit:** free text with a `<datalist>` of `pcs, g, kg, ml, l, pack`, optional; shown as "3" or "3 pcs". The server now trims and lowercases `unit` (own commit, schema tests added). **The datalist (`UNIT_SUGGESTIONS` in `client/src/schemas/items.ts`) and feature 07's Snap-to-Add unit enum (`library-docs.md`) must stay in sync.**
- **Pills follow `ui-tokens.md`:** more than 7 days green, 4–7 amber, 1–3 red, `<= 0` "Expired", `null` neutral "No expiry". (The carry-over's "1–7 warning" was shorthand.)
- **Shared `ItemsTable`** (search, table that stacks into cards below 768px, client-side pagination at 10, delete confirm via a native `<dialog>`). The expiring page has "Cook it" and Delete, no Edit (Edit navigating back to the dashboard was deferred).
- **Edit is inline:** the form is keyed by item id and switches to edit mode; below 1024px Edit scrolls to the form, focuses it after the remount, and the row is highlighted. Deleting the item being edited exits edit mode.
- **Global 401 handler** (`main.tsx`): any query/mutation 401 (except the `me` query) sets `me` to `null` AND removes every other cached query, so the next login on that tab never sees the previous user's pantry. Silent redirect to /login, no message.
- **Mutations** invalidate `["items"]` (which covers the expiring key). Delete invalidates on settle, so a 404 (already deleted elsewhere) refreshes the list too. No optimistic updates.
- **Verified in a real browser** (Playwright + Edge, run from the scratchpad, not added to the repo): 40 checks on the demo user at desktop and 390px width, covering client and server validation, unit lowercasing, no-expiry, edit/cancel/delete flows, Esc on the dialog, expiring count and page, search, pagination, mobile cards and focus, a forced 401 redirect, a 404 on delete, and no stale rows after re-login (confirmed to fail with the cache-clearing line removed). Test data was deleted afterwards; the demo pantry is empty again.
- **`/code-review` outcome (1 important, 3 nits, all fixed):** the 401 cache leak above; focus landing on the old form on mobile; the edit form flashing empty after save; 404-on-delete not refreshing. 85 server tests, client build clean.
- **Skills:** they live in the developer's global `~/.claude/skills/`, not in the repo (`AGENTS.md` now points there). `architect` ran at the start of the feature; `imprint` ran after the review fixes and `context/ui-registry.md` now covers the Feature 06 components. The `/code-review` skill stood in for the `review` skill.

### 2026-12-28 — Feature 07 decisions (branch `feature/07-snap-to-add-api`)

- **Expiry may be `null`** for foods that don't meaningfully expire (salt, honey, sugar), matching "No expiry date".
- **Printed dates are returned as read**, even if today or past: the item is not dropped and the date is not replaced with an estimate. Ambiguous printed dates are read day-first (DD/MM). Month and year only means the last day of that month.
- **Identical products are merged** into one item with the quantities added, keeping the earliest date. **Merging is done on the server** (this replaces the plan's assumption 7, which left it to the prompt): Gemini returns one row per receipt line with its raw `lineText`, and the server merges rows with the same text, name and unit (a generic line can cover different products, and different units can't be added), then applies the 50 limit. Product photos have no line text, so there the model still counts.
- **Printed dates are parsed on the server** from raw `printedDate` text, because the model read `09/06/2027` as 6 September despite the day-first rule. Unparseable formats use the model's date.
- **Image resolution `ultra_high`**, `MAX_IMAGE_EDGE` stays 1568 (see library-docs).
- **Uploads in progress:** at most 2 per IP and 6 overall, freed when the response closes. An abandoned AI call still finishes (30s at most) without holding a slot.
- **Upload guard:** 60 uploads/hour per IP on AI routes, after `requireAuth` and before the file is read; images over 60 megapixels → 413.
- **Stalled calls:** one real receipt call hit the 30s limit, then succeeded twice in under 3s (cause unknown). Each attempt now times out at 12s with one retry, 30s total; a 503 waits 1.5s before the retry.
- **Known, left as is (from review):** (a) glove lines on a receipt (`SMILEX GUANT.`) can come back as food with `medium` confidence; the review screen lets the user remove them. (b) A database error while reserving the daily count still uses an hourly slot, although Gemini is never called.
- **Bad AI rows:** validate row by row; drop invalid rows and report `skippedCount`; never repair a row (an invalid expiry must never become `null`). Max 50 rows, extras counted as skipped. 502 only for invalid JSON, a missing item list, or every row bad. An empty list is a 200 with `skippedCount: 0`. Log the failing field of each skipped row, never its contents.
- **Response shape:** `{ items: [{ name, quantity, unit, expiry, expiryEstimated, confidence }] }`. Field names match bulk save, which ignores the last two. The AI returns no purchase date.
- **Gemini API:** Interactions (`client.interactions.create`) with `store: false`, asserted by a test. SDK retries are off (`maxRetries: 0`); the single retry is our own. Model name kept in one constant. **Live-tested 2026-12-28:** `gemini-3.5-flash-lite` accepts images with a JSON schema (grocery photo: 3 of 3 foods; junk photo: empty list).
- **Known limit: receipt quantity lines are not applied.** On the test receipt, `6 X 0,40` above the water line comes back as 1 water (0 of 5 returned results, 2026-12-30). The prompt rule for it has no effect. Also tried once and reverted: returning quantity lines as their own rows and matching them on price on the server (0 of 5 again; cause not investigated). Users correct it on the review screen.
- **Real-photo results (2026-12-30):** printed dates and salt right in every returned result; no non-food items in the returned results for the committed code; Socado Assortite = 3 in 4 of 5 runs. Model output varies between runs.
- **AI limits** (supersede "10/hr per session"): 10/hr per user account; demo 5/hr per IP; daily caps 50 demo (`AI_DEMO_DAILY_CAP`) and 200 total including demo (`AI_TOTAL_DAILY_CAP`), stored in Mongo (one document per UTC day, atomic increment) so restarts don't reset them. Hourly limits stay in memory. Snap-to-Add and Fridge Chef share them. Only requests that reach Gemini count.

#### Carry-overs for feature 08

- **Show "Estimated" next to expiry dates where `expiryEstimated` is true** (that includes "No expiry date" rows).

- **When the AI is busy** (429 or 502), keep the photo and show "The AI is busy, try again" with a Retry button.
- **Make quantities easy to spot and edit** on the review screen: receipt quantities are the least reliable field.

- **Flag review rows whose expiry is today or in the past.** Snap-to-Add returns printed dates as read, and `POST /api/items/bulk` rejects them, so the user must fix or remove those rows before confirming.

#### Carry-overs for feature 15

- **Before the public deploy, check whether Gemini's current API terms require the paid tier to serve users in the EEA** (and the UK/Switzerland).
- **Gemini availability:** on 2026-12-30, 8 of 26 Gemini attempts returned 503. Measure again before deploying, and consider the paid tier or a fallback model.
- **Receipt timing margin:** successful receipt calls took up to about 10s against the 12s attempt limit, and in the reverted quantity-row experiment (longer output) 2 attempts hit the limit. Measure long receipts again before deploying.
- **Very long receipts are untested.** Output is capped at 8192 tokens; by estimate a receipt with around 90 or more food lines would be cut off and return 502. Measure along with the timing.
- **Open review nits (2026-12-30):** merged weights are not rounded (0.6 + 0.7 gives 1.2999999999999998); a row is dropped if `lineText` or `printedDate` is over 200 characters, although neither is returned.
- **Not tried on a photo:** identical products with different dates (the prompt asks for the earliest).
- **Mongoose 9.13.4 to 9.13.5** for GHSA-5cx5-32j5-vrmm. The app was not exposed: it never passes request data as query or aggregate options.

---

## Notes

_Add notes here as the build progresses — workarounds, patterns, anything that differs from the context files._
