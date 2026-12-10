Read @AGENTS.md first — it is the single source of truth for this project.

---

# Memory — Feature 04 (React Scaffold + Auth UI)

Last updated: 2026-12-10

## What was built

- Branch `feature/04-react-scaffold-auth-ui`, PR #78 (CI green). Feature 04 is ticked in `context/progress-tracker.md`, which has the full decision log, code-review outcome and carry-overs.
- Vitest on the server (merged earlier as PR #77): `npm test -w server`, CI runs it. 17 tests (auth schemas, `isDemoEmail`). Test only security-critical pure logic; don't chase coverage.
- Server: `PublicUser` now has `isDemo: boolean` (set by `toPublicUser`; `config/demo.ts` exports `isDemoEmail`). Shared `types/api.ts` is byte-identical on both sides.
- Client (`client/src/`): Vite + Tailwind v4 + React Router 7 + TanStack Query 5. `api/client.ts` (`apiFetch`, `ApiRequestError`), `hooks/useAuthApi.ts`, `context/AuthContext.tsx` (loading / unauthenticated / authenticated / error with Retry), `App.tsx` (GuestOnlyRoute, ProtectedRoute + AppLayout, placeholder pages for `/dashboard`, `/fridge-chef`, `/recipes`, `/notes`, NotFound), shared components (Button, Card, Input, FieldError, FormError, Toast, Skeleton, ErrorCard, FreshnessPill, Navbar, ProfileMenu, DemoBanner, AuthCard…), landing, login and signup pages. Patterns are recorded in `context/ui-registry.md`; `--shadow-card` is in `ui-tokens.md`.
- Mongoose security patch 8.24.8 → 8.24.13 (lockfile only, own commit) to keep the CI audit step green.

## Decisions made

- Demo detection uses the server's `isDemo`; the client never hardcodes the Guest email.
- Logged-in users hitting `/`, `/login`, `/signup` go to `/dashboard`. Only a 401 redirects to `/login`; 500/network shows an error state with Retry.
- Logout (all users) and the demo banner's signup link end the session with a full page load (`window.location.replace`), because client-side navigation while still authenticated gets bounced back by GuestOnlyRoute, and `queryClient.clear()` detaches AuthContext's observer. `useLogout(destination)`.
- Query client uses `networkMode: "always"`, so offline requests fail immediately with "Can't reach the server" and nothing queues.
- Fonts load from Google Fonts via CSS `@import`; left as is (noted in tracker).
- **Branching rule (standing):** on `main` at the start of a feature, cut `feature/NN-short-name`; on any other branch, ask whether it is the accepted branch before proceeding.
- Feature 03 decisions still hold: server-side Mongo sessions (7 days, rolling, cookie `connect.sid`), no JWTs, demo login by email via `findDemoUser()` (feature 14's cron must reuse it), in-memory rate limiters (single instance only), same 401 for unknown email and wrong password.

## Problems solved

- Browser verification is possible: playwright-core driving installed Edge (`channel: "msedge"`), scripts kept outside the repo (scratchpad). Block Google Fonts requests in the test browser on slow wifi.
- Run dev servers with `run_in_background` `npm run dev` (API :3000, Vite :5173); a duplicate launch gives EADDRINUSE. Kill by port with PowerShell (`Get-NetTCPConnection` + `Stop-Process`). Use absolute paths on Windows.
- Mongoose advisories can fail the CI audit step: `npm audit fix` and commit the lockfile alone.
- A `userName` unique index with a collation needs an explicit name; run `Model.diffIndexes()` before `syncIndexes()`.

## Current state

- Works: client and server build and typecheck, 17 server tests, `npm audit` 0, 30 checklist browser checks and 9 per-finding regression checks, CI green on PR #78.
- Atlas holds only the Guest user and the developer's own `foodLover` account. Keep both.
- Not done: Items, Recipes and Notes APIs, all AI code, Gemini SDK, cron. The dashboard and other pages are placeholders.
- Still unproven: the 11000 duplicate-key mapping on signup (race test can't show which layer rejected).
- `config/.env` and `notes.txt` are untracked/ignored; never read, copy or commit them. The developer rotates credentials themselves.

## Next session starts with

Check the PR is merged, then cut `feature/05-items-api` from updated `main` and run `architect` before coding. Read "Carry-overs for feature 05" in the tracker: a 401 from any data request should flip the client to logged out immediately (global query/mutation error handler setting `me` to null); `FreshnessPill` takes `daysLeft`, computed on the server; every Items query is ownership-filtered (`{ _id, user }`, cross-user → 404); test `daysLeft` math and ownership helpers with Vitest.

## Open questions

- Gemini: `gemini-3.5-flash-lite` is confirmed free for this key. Verify the call shape (Interactions API vs `generateContent`) against the installed `@google/genai` types at the start of feature 07 (`library-docs.md` marks it provisional).
- Real Google Fonts rendering was not verified in the test browser.
