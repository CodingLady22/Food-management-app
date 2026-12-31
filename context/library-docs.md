# Library Docs

Project-specific usage patterns for third party libraries. Read the relevant section before implementing any feature that touches these libraries.

Order of authority:

```
MCP server (real-time docs) → Skills via AGENTS.md → This file → General training knowledge
```

Never rely on training knowledge alone for library APIs — verify against current docs, especially for the Google GenAI SDK and Mongoose 8.

---

## @google/genai (Gemini)

Verified in feature 07 against `@google/genai` 3.12.0 and live calls. We use the **Interactions API** (`client.interactions.create`); `generateContent` is legacy.

### The call (`server/src/ai/gemini.ts`, used by every AI feature through `generateJson`)

```typescript
const interaction = await client.interactions.create(
  {
    model: MODEL,                  // env.GEMINI_MODEL, read in this one place
    store: false,                  // always: the default keeps requests on Google's side (asserted by a test)
    automatic_continuation: false, // one request per call
    input: [
      { type: "text", text: prompt },
      { type: "image", data: base64, mime_type: "image/jpeg", resolution: "ultra_high" },
    ],
    generation_config: { max_output_tokens: 8192 },
    response_format: { type: "text", mime_type: "application/json", schema },
  },
  { maxRetries: 0, signal }, // the single retry is ours, see below
);
interaction.output_text; // untrusted: JSON.parse, then Zod
interaction.usage;       // total_input_tokens, total_output_tokens, total_thought_tokens
```

- **Timeouts and retry:** each attempt gets 12s, with one retry (on timeout, network failure, 408, 429 or 5xx), inside a 30s total. A 503 waits 1.5s before the retry (0.5s otherwise). We do this ourselves (`withRetry`) so a stalled call is retried and there are never more than two requests. A retried upload still counts once against the hourly limits and daily caps, so Gemini requests can be up to twice the counted uploads.
- Errors expose the HTTP status as `status` or `statusCode`. 429 maps to 429, everything else to 502.
- `GOOGLE_GEMINI_BASE_URL` redirects the SDK, which is handy for testing against a local fake without using quota.

### Images (`server/src/utils/image.ts`)

`sharp`: rotate upright, fit inside **1568 px** on the long edge without enlarging, re-encode as JPEG (drops EXIF, including location). Over 60 megapixels is a 413. The real format is checked here; the upload mimetype is only the client's claim. 
**Receipts need `resolution: "ultra_high"`.** Tested on a full-resolution long receipt: with the default resolution, products were missed or misread (water, plates, liqueur names); with `ultra_high` at 1568 px all 23 food products were found. A larger `MAX_IMAGE_EDGE` alone helped unevenly. `ultra_high` costs about 2,900 input tokens per call instead of 1,600, and successful calls took up to about 10s against the 12s attempt limit.

### Rules

- Always include today's date in prompts (the model can't know it)
- **Printed dates:** ask for the raw text (`printedDate`) and parse it on the server (`ai/printedDate.ts`), day first; month and year only means the last day of that month; several dates mean the latest; space-separated dates need a four-digit year. The model read `09/06/2027` as 6 September even when told "day first". Text the parser can't read (month names, no year) falls back to the model's `expiry`
- **Receipts:** the model returns one row per line with its raw text (`lineText`) and never merges; `ai/snapReply.ts` merges rows with the same text, name and unit (sum quantities, earliest date, lower confidence) and applies the 50-item limit afterwards. Raw text fields never reach the API response
- AI replies are validated row by row (`ai/snapReply.ts`): bad rows are dropped and counted, never repaired
- Log token usage and duration after every call; never log image data or reply contents
- The model id comes from `GEMINI_MODEL`, never hardcoded in service code
- Never surface raw provider messages
- **Privacy:** on Gemini's free tier, submitted content may be used by Google to improve its products. Do not send anything sensitive; keep the demo-mode copy honest about this (see progress-tracker decision)

---

## Mongoose 8

- **Promises only** — callbacks were removed in v7. `await Model.findOne(...)`, never `Model.findOne(query, cb)` (v1 did this; it now throws)
- `.lean()` on every read that only renders data
- Define indexes in schemas: `user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true }`
- Compound ownership filters per code-standards.md — no bare `findById` on user-owned collections
- Connection in `config/database.ts`; exit process on initial connection failure

---

## Passport + express-session

- Local strategy only, unchanged logic from v1 (bcrypt compare in User model method)
- Session store: `connect-mongo` pointing at the same MongoDB
- **API-mode auth middleware** — the SPA owns redirects:

```typescript
export function ensureAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ error: "Not authenticated" });
}
```

- `POST /api/auth/demo` performs `req.logIn(guestUser)` where guestUser is fetched by `DEMO_USER_ID` env var — the demo user is a normal User document, no fake middleware, no Mixed types

---

## Multer

`middleware/upload.ts` holds `aiImageUpload`: memory storage (never disk), one file in the `image` field, 10MB, jpeg/png/webp. Missing file 400, too large 413, wrong type 415. Route order for every AI route: `requireAuth → upload limiter (60/hour per IP) → in-progress limiter (2 per IP, 6 overall; slot freed when the response closes) → aiImageUpload → readImage → hourly limiter → handler` (which reserves the daily count, then calls the AI). The recipe (Cloudinary) config arrives in feature 11.

---

## Cloudinary

- Keep the v1 flow: upload on create, `destroy(oldPublicId)` before replacing on update, `destroy` on delete
- v2 fix: recipe image is optional (Fridge Chef recipes have none) — guard all Cloudinary calls with `if (recipe.cloudinaryId)`

---

## TanStack Query v5

- One `QueryClient` in `main.tsx`, defaults: `staleTime: 30_000`, `retry: 1`
- Query keys centralised in `hooks/queryKeys.ts`:

```typescript
export const keys = {
  me: ["me"] as const,
  items: ["items"] as const,
  expiring: ["items", "expiring"] as const,
  recipes: ["recipes"] as const,
  feed: ["recipes", "feed"] as const,
  saved: ["recipes", "saved"] as const,
  recipe: (id: string) => ["recipes", id] as const,
  notes: ["notes"] as const,
};
```

- Mutations invalidate their list key; bulk item creation invalidates both `items` and `expiring`

---

## Vite

- Dev proxy in `vite.config.ts`: `/api` → `http://localhost:3000` (cookies work in dev without CORS)
- Production: `vite build` → Express serves `client/dist` with an SPA fallback (`app.get("*", ...)` after API routes)

---

## node-cron

- Unchanged from v1: `0 0 * * *` deletes all Items belonging to the demo user
- v2 additions: also wipe demo user's Notes and Fridge Chef-generated Recipes; wrap in try/catch + logger

---

## express-rate-limit

- AI routes only, one limit shared by all AI features. Hourly, in memory: keyed by user id (10/hour), or by IP for the demo user (5/hour, identified via `req.user.isDemo`)
- Daily caps live in Mongo, not in express-rate-limit: see code-standards.md security rule 6
- Count a request only when it is about to reach Gemini, so upload validation failures use no allowance
- 429 response: `{ error: "AI limit reached. Try again later." }`
