Read @AGENTS.md first — it is the single source of truth for this project.


---

# Memory — Feature 06 (Dashboard UI)

Last updated: 2026-12-28

## What was built

- Branch `feature/06-dashboard-ui`, PR #81 open (CI green: server, client, audit). Four commits: `fix(items)` unit trim+lowercase (server, +2 tests, 85 total), `feat(dashboard)`, `fix(dashboard)` from `/code-review`, `docs` (skills path + imprint). Feature 06 is ticked in `context/progress-tracker.md`, which holds the full decision log.
- Client: `pages/dashboard/DashboardPage.tsx` and `ExpiringPage.tsx` (route `/dashboard/expiring`), `components/ItemsTable.tsx` (search, table/cards, 10-row client pagination, delete confirm), `ItemForm.tsx` (add + inline edit), `ConfirmDialog.tsx` (native dialog), `FreshnessPill` now `number | null`, Button `danger` variant, `api/items.ts`, `hooks/useItemsApi.ts`, `schemas/items.ts`, global 401 handler in `main.tsx`.
- `AGENTS.md` now points to the global skills at `~/.claude/skills/`; `context/ui-registry.md` imprinted for the new components.

## Decisions made

- Date rules stay on the server; client checks only name, quantity > 0, date-or-"No expiry date". No `min` on date inputs. Server `fields[]` show under the named field.
- Unit: free text + datalist `pcs, g, kg, ml, l, pack`, optional, server lowercases. **`UNIT_SUGGESTIONS` (client/src/schemas/items.ts) must stay in sync with feature 07's Snap-to-Add unit enum.**
- Pills follow ui-tokens: >7 green, 4-7 amber, 1-3 red, <=0 Expired, null neutral "No expiry".
- Expiring page: "Cook it" + Delete only, no Edit (Edit navigating back to the dashboard deferred). Snap to Add is disabled with "Coming soon" (wired in 08).
- 401 handler: sets `me` to null AND removes every other cached query (no reload on this path, unlike logout); silent redirect. Delete invalidates on settle so a 404 refreshes the list.
- Standing rules unchanged: branching rule, server-side sessions, `isDemo` from the server, `networkMode: "always"`, full page load on logout, never read `.env`/`config/.env`/`notes.txt`.

## Problems solved

- No browser tool in-session: Playwright is installed in the scratchpad (outside the repo) and drives the installed Edge (`channel: "msedge"`), no browser download. Script: `<scratchpad>/verify06.mjs` (40 checks); may be cleared, rewrite if needed. Playwright gotchas: `getByLabel("Expiry date")` also matches "No expiry date" (use `exact: true`); React `useId` ids contain colons, so use `[id="..."]` not `#id`.
- Skills live in `~/.claude/skills/`, not the repo; if one is not in the session's skill list, read its SKILL.md and follow it.
- Keyed edit form remounts, so mobile focus must run in an effect after render, not in the click handler.

## Current state

- Works: everything in the feature, verified in a real browser (desktop and 390px) against real Atlas as the demo user; build, typecheck, 85 tests clean. Demo pantry is empty again; Atlas holds only Guest and `foodLover`.
- Known gaps: no automated client tests (per tracker); `Input` has no disabled style (flagged in ui-registry); Google Fonts rendering unverified; the `review` skill was not run (`/code-review` stood in); 11000 duplicate-key mapping on signup still unproven.

## Next session starts with

Check PR #81 is merged (pull `main`), then cut `feature/07-snap-to-add-api` and run `architect`. First verify the Gemini call shape (Interactions API vs `generateContent`) against the installed `@google/genai` types; `library-docs.md` marks it provisional. Real photos (grocery, fridge, junk) are required before marking 07 done. Read the tracker for the AI hard-safety rules (Zod-validate output, rate limits, no DB writes by the AI).

## Open questions

- Gemini: `gemini-3.5-flash-lite` is confirmed free for this key; the call shape is still to verify (above).
- Whether the expiring page should later get Edit (navigate to `/dashboard` with the item preselected).
