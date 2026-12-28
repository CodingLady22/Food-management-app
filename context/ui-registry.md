# UI Registry

Living document. Updated after every component is built. Read this before building any new component — match existing patterns exactly before inventing new ones.

---

## How to Use

Before building any component:

1. Check if a similar component already exists here
2. If yes — match its exact classes
3. If no — build it following ui-rules.md and ui-tokens.md, then add it here

After building any component — update this file with the component name, file path, and exact classes used.

Components expected to become shared early (build once, reuse):
FreshnessPill, Card, TintedCard, PrimaryButton/SecondaryButton, Input + FieldError, DataTable, EmptyState, ImageUploadZone, AIBadge, ConfirmDialog, Toast.

---

## Components

Captured in feature 04 (2026-11-15). All files are under `client/src/`. Tokens only: no hex values, no raw Tailwind colours.

### Button (primary / secondary / ghost / danger)

File: `components/Button.tsx` (`buttonStyles()` is also used on `<Link>`s)
Last updated: 2026-12-28

| Property      | Primary                                        | Secondary                                                     | Ghost                                                |
| ------------- | ---------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------- |
| Background    | `bg-accent`                                    | `bg-surface`                                                  | none                                                 |
| Border        | none                                           | `border border-border-strong`                                 | none                                                 |
| Text          | `text-accent-foreground`                       | `text-text-primary`                                           | `text-text-secondary`                                |
| Hover         | `hover:bg-accent-hover`                        | `hover:bg-surface-secondary`                                  | `hover:text-text-primary`                            |

Shared across all variants: `rounded-md px-4 py-2 text-sm font-semibold gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed`; `fullWidth` adds `w-full`.

**Danger (feature 06):** `bg-danger text-text-inverse hover:opacity-90`, same shared shape. Used only for the destructive confirm in `ConfirmDialog`; every other destructive trigger is an icon button, not a danger button.

**Pattern notes:** `type` defaults to `"button"`. Links that look like buttons use `className={buttonStyles(variant)}`, never a `<button>` inside a `<Link>`. Pending state changes the label (for example "Logging in…") and sets `disabled`.

### Card

File: `components/Card.tsx`
Last updated: 2026-11-15

| Property      | Class                                |
| ------------- | ------------------------------------ |
| Background    | `bg-surface`                         |
| Border        | `border border-border`               |
| Border radius | `rounded-xl`                         |
| Spacing       | `p-5` (auth card and sneak peek use `p-6`) |
| Shadow        | `shadow-card` (token from `ui-tokens.md`) |

**Pattern notes:** every content block is a white card on the cream background. Tinted blocks (hero panel, stat cards, feature icon squares) use `bg-mint`, `bg-cream-yellow`, `bg-peach` or `bg-ai-light` with `rounded-xl` and no border, and are not `Card`s.

### Input + FieldError

Files: `components/Input.tsx`, `components/FieldError.tsx`
Last updated: 2026-11-15

| Property        | Class                                                                 |
| --------------- | --------------------------------------------------------------------- |
| Label           | `mb-1 block text-xs font-medium text-text-secondary` (above the input) |
| Background      | `bg-surface`                                                          |
| Border          | `border border-border-strong`; error state `border-danger`            |
| Border radius   | `rounded-md`                                                          |
| Spacing         | `px-3 py-2.5`                                                         |
| Text            | `text-sm text-text-primary`, `placeholder:text-text-muted`            |
| Focus           | global `:focus-visible` 2px accent outline (never removed)            |
| Error text      | `mt-1 text-xs text-danger`                                            |

**Pattern notes:** label is always visible and linked with `useId`; errors set `aria-invalid` and `aria-describedby`. Inline field errors come from client Zod or the API's `fields[]`.

### FormError (form-level message)

File: `components/FormError.tsx`
Last updated: 2026-11-15

`rounded-md border-l-4 border-danger bg-danger-light px-3 py-2 text-sm font-semibold text-danger`, `role="alert"`.

**Pattern notes:** for 401/409/429/network errors. 400 field errors go under inputs instead.

### Toast

File: `components/Toast.tsx` (`ToastProvider`, `useToast().show(type, message)`)
Last updated: 2026-11-15

| Property | Success                                    | Error                                  |
| -------- | ------------------------------------------ | -------------------------------------- |
| Classes  | `border-fresh bg-fresh-light text-fresh`   | `border-danger bg-danger-light text-danger` |

Shared: `rounded-md border-l-4 px-4 py-3 text-sm font-semibold shadow-card`; container `fixed right-4 top-4 z-50`; auto-dismiss 4s; `aria-live="polite"`.

### FreshnessPill

File: `components/FreshnessPill.tsx`
Last updated: 2026-12-28

Shape: `inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold`. Fresh (more than 7 days) `bg-fresh text-text-inverse`; 4–7 days `bg-warning text-warning-text`; 1–3 days `bg-danger text-text-inverse`; expired (0 or less) `bg-danger text-text-inverse` labelled "Expired"; no expiry (`daysLeft === null`) is the one neutral pill, `bg-surface-secondary text-text-secondary border border-border`, labelled "No expiry".

**Pattern notes:** always includes text ("6 days left"), never colour alone. The only place these colours appear as solids. `daysLeft` comes from the server (`number | null`); the pill never computes dates. Thresholds come from `ui-tokens.md`, not from the build plan's shorthand.

### Skeleton / PageSkeleton / ErrorCard

Files: `components/Skeleton.tsx`, `components/PageSkeleton.tsx`, `components/ErrorCard.tsx`
Last updated: 2026-11-15

Skeleton: `animate-pulse rounded-md bg-surface-secondary`. ErrorCard: a `Card` with `max-w-md text-center`, heading `text-[17px] font-bold`, body `text-text-secondary`, and a primary Retry button.

**Pattern notes:** full pages load with skeletons, never spinners (spinners are for AI operations, teal). Query errors use ErrorCard with Retry.

### Navbar (logged in) and PublicNav (landing)

Files: `components/Navbar.tsx`, `components/NavItems.tsx`, `components/ProfileMenu.tsx`, `pages/landing/PublicNav.tsx`
Last updated: 2026-11-15

| Property      | Class                                                                                  |
| ------------- | -------------------------------------------------------------------------------------- |
| Bar           | `sticky top-0 z-40 border-b border-border bg-surface`, height `h-16`                   |
| Link active   | `text-accent underline decoration-2 underline-offset-8`                                |
| Link inactive | `text-text-secondary hover:text-text-primary`                                          |
| Link type     | `text-sm font-semibold`                                                                |
| Menu panel    | `rounded-lg border border-border bg-surface p-2 shadow-card`                           |

**Pattern notes:** links are Inventory, Fridge Chef, Recipes, Notes. On mobile the links move to a second row under the bar. The profile dropdown is a plain disclosure (`aria-expanded`, no `menu` roles) and closes on outside click, Escape (focus returns to the trigger), focus leaving it, and route changes.

### DemoBanner

File: `components/DemoBanner.tsx`
Last updated: 2026-11-15

`bg-cream-yellow py-2 text-center text-[13px] text-text-primary`, with a bold underlined button that ends the demo session and opens `/signup` (a plain link would be redirected back). Shown only when `user.isDemo`.

### AuthCard (login and signup shell)

File: `components/AuthCard.tsx`
Last updated: 2026-11-15

A `Card` with `w-full max-w-[420px] p-6`, centred on the cream page. Logo on top, heading `text-2xl font-bold`. Swap link uses `font-semibold text-accent hover:underline`. Below sits `OrDivider` and a secondary full-width demo button.

### Landing patterns

Files: `pages/landing/*`
Last updated: 2026-11-15

Hero is a `rounded-xl bg-mint` panel (`p-6 md:p-12`), headline `text-4xl md:text-5xl font-extrabold`. Feature cards are `Card` with a `h-11 w-11 rounded-lg` tinted icon square. Sneak-peek stat cards are `rounded-xl p-5` on `bg-mint`, `bg-cream-yellow` or `bg-peach`, with the number at `text-[28px] font-bold`. Table header is `text-xs font-semibold text-text-secondary` with `border-t border-border` row dividers. Below `md` the table is replaced by stacked rows: `rounded-lg border border-border p-3`, name `font-semibold`, quantity `text-xs text-text-muted`, pill on the right.

**Pattern notes:** phone visual and sneak-peek use static sample data, labelled "Sample data" where shown. Icons are emoji (no icon library yet).

### ItemsTable (the inventory DataTable)

File: `components/ItemsTable.tsx` (used by `/dashboard` and `/dashboard/expiring`)
Last updated: 2026-12-28

| Property            | Class                                                                              |
| ------------------- | ---------------------------------------------------------------------------------- |
| Container           | `Card`; title `text-[17px] font-bold`                                              |
| Table header        | `border-b border-border text-xs text-text-secondary`, cells `font-medium`          |
| Row                 | `border-b border-border last:border-0`, cells `py-3 pr-3`                          |
| Item name           | `font-semibold`                                                                    |
| Dates / secondary   | `text-text-secondary`                                                              |
| Row being edited    | `bg-accent-light` (rows and mobile cards)                                          |
| Mobile card         | `rounded-lg border border-border p-3`; name `font-semibold`, meta `text-xs text-text-secondary` |
| Icon button         | `h-8 w-8 rounded-md text-text-secondary hover:bg-surface-secondary hover:text-text-primary` |
| Text action ("Cook it", Previous/Next) | `text-sm font-semibold text-accent hover:underline`; disabled `text-text-muted` |
| Search input        | `rounded-md border border-border-strong bg-surface px-3 py-2 text-sm placeholder:text-text-muted` |
| Empty / no match    | `py-6 text-center text-text-secondary`                                             |

**Pattern notes:** a table at `md` and up, stacked cards below 768px (same data, `hidden md:table` / `md:hidden`). Icon buttons are inline SVG with `aria-label="Edit {name}"` / `"Delete {name}"`. Dates print as "12 Dec 2026", formatted as UTC so the day never shifts. Quantity shows "3" or "3 pcs". Pagination is client-side, 10 rows, `Page N of M`, shown only above one page. Reuse this for any list that pairs search with row actions (not for Recipes/Notes, which are card grids).

### ItemForm (add / edit)

File: `components/ItemForm.tsx`
Last updated: 2026-12-28

Stacked `Input`s with `gap-3` inside a `Card` (the page supplies the card and heading `text-[17px] font-bold`). Quantity and Unit sit in a two-column `grid grid-cols-2 gap-3`. The primary submit is full width; edit mode swaps the "OR" block for a full-width secondary Cancel. The checkbox row is `mt-2 flex items-center gap-2 text-sm text-text-secondary` with `h-4 w-4 accent-accent`.

**Pattern notes:** server `fields[]` and client Zod errors both land under the named input via `FieldError`; form-level failures use `FormError`. Unit is free text with a `<datalist>` (kept in sync with the Snap-to-Add unit enum). A disabled control (Snap to Add, the expiry input when "No expiry date" is ticked) relies on the shared `disabled:opacity-60` for buttons only; see the flags below for inputs. Keyed by item id by the page so edit/add switches remount it.

### ConfirmDialog

File: `components/ConfirmDialog.tsx`
Last updated: 2026-12-28

| Property      | Class                                                              |
| ------------- | ------------------------------------------------------------------ |
| Surface       | native `<dialog>`: `rounded-xl border border-border bg-surface p-0 shadow-card` |
| Backdrop      | `backdrop:bg-black/40`                                             |
| Width         | `w-[calc(100vw-2rem)] max-w-sm`, centred with `m-auto`              |
| Title         | `text-[17px] font-bold`                                            |
| Message       | `mt-2 text-sm text-text-secondary`                                 |
| Actions       | `mt-5 flex justify-end gap-2`: secondary Cancel, danger confirm    |

**Pattern notes:** uses `showModal()` for the focus trap and Esc. Esc and backdrop click both call `onCancel` and are ignored while `busy`. Reuse for recipe and note deletes.

### Quick-access cards (dashboard top row)

File: `pages/dashboard/DashboardPage.tsx`
Last updated: 2026-12-28

`flex items-center gap-3 rounded-xl p-5 font-bold transition-shadow hover:shadow-card`, tinted `bg-mint` (Fridge Chef, My Notes) or `bg-cream-yellow` (Soon to Expire), no border, emoji icon at `text-2xl`. The Soon to Expire card carries a secondary `View Expiring` link button via `buttonStyles("secondary")` and a `text-sm font-medium text-text-secondary` count line.

**Pattern notes:** whole-card links (`<Link>`) except the Soon to Expire card, which is a `div` because it holds its own button. These are not `Card`s (see the Card note). Reuse the shape for any "entry point" element.

### Flags from extraction

- `Input` has no tint or disabled style yet; add when a form needs it.
- `Input` also has no disabled style: the expiry date input looks the same when it is disabled by "No expiry date". Add one (for example `disabled:bg-surface-secondary disabled:text-text-muted`) when it is next touched.
- `ItemsTable` (the `DataTable`) and `ConfirmDialog` are built. `EmptyState` is still inline per page (a centred `py-6` block with text and buttons); extract it when a third page repeats it. `ImageUploadZone` and `AIBadge` are still unbuilt. The AI pill on `PhoneVisual` is a one-off and should become `AIBadge` in feature 08.
