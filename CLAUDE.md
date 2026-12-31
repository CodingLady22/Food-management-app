Read @AGENTS.md first — it is the single source of truth for this project.


---

# Memory — Feature 07 (Snap-to-Add API)

Last updated: 2026-12-30

## What was built

- Branch `feature/07-snap-to-add-api`, pushed, PR #82 open. `POST /api/ai/snap-to-add` (`server/src/ai/`, `routes/ai.routes.ts`, `middleware/aiLimiters.ts`, `middleware/upload.ts`, `models/AiUsage.ts`). Feature 07 is ticked in `context/progress-tracker.md`, which holds the decisions, known limits and notes for features 08 and 15.
- Also on the branch: review fixes to date parsing and receipt merging, and Mongoose 9.13.4 to 9.13.5 (GHSA-5cx5-32j5-vrmm; the app was not exposed).

## Decisions made

- Printed dates are parsed on the server, day first; the model's own reading is only the fallback.
- The model returns one row per receipt line; the server merges rows only when line text, name and unit all match, then applies the 50-item limit.
- Receipt quantity lines (`6 X 0,40`) are a known limit. Two approaches failed; the developer said no more tuning.
- Image input uses `resolution: "ultra_high"` at 1568 px.
- Standing rules unchanged: branching rule, never read `.env`/`config/.env`/`notes.txt`, push only when the developer says so.

## Problems solved

- Updating one package with `npm install` added a second `mongodb` driver and broke the typecheck (`config/session.ts`). Fix: change only that package's lockfile entry, then `npm ci`.
- No root `test` or `typecheck` script: use `npm test -w server` and `npm run typecheck -w server`.
- Test photos are outside the repo in `..\intellipantry-test-photos\` (receipt, grocery, expiry, junk). The end-to-end and real-photo scripts lived in the session scratchpad and may be gone; rewrite if needed.
- Browser checks: Playwright from the scratchpad driving installed Edge (`channel: "msedge"`). `getByLabel("Expiry date")` also matches "No expiry date" (use `exact: true`); `useId` ids need `[id="..."]`.

## Current state

- On the final code, locally: 165 tests, typecheck, build, `npm audit` (0 vulnerabilities) and 37 end-to-end checks pass. Expiry and receipt photos pass, except water quantity.
- **CI has not run on PR #82.** The first run (52836710206) got no runner and was cancelled; the re-run was cancelled too. GitHub had an open incident, "Run start delays for Actions runners".
- This memory section is not committed yet.

## Next session starts with

Re-run CI on PR #82 (`gh run rerun 52836710206`). Once green and the developer has merged it, pull `main`, cut `feature/08-...` (name from `context/build-plan.md`) and run `architect`. Read the Feature 08 notes in the tracker first: keep the photo and offer Retry when the AI is busy, make quantities easy to edit, flag past or today expiry, show "Estimated".

## Open questions

- Feature 15: does Gemini require the paid tier for EEA users; measure 503s and long-receipt timing again before deploying.
- Whether the expiring page should later get Edit (navigate to `/dashboard` with the item preselected).
