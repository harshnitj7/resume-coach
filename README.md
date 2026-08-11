# The Redline — AI Résumé & Cover Letter Coach

**Live URL:** _add after deploying — see `DEPLOYMENT_CHECKLIST.md`_
**Repo:** _add your GitHub URL here_

## What it does

Paste a résumé or cover letter and get it marked up the way a sharp human
editor would: an honest 0–100 score, a plain-language verdict, specific
strengths and weaknesses, ATS keyword gaps against a job description, and a
handful of concrete line edits shown as real redlines — the original phrase
struck through, the rewrite in red ink, and a one-line reason it's stronger.

**Who it's for:** job seekers who have a draft already and want a second,
unsparing pair of eyes on it before they hit "apply" — not a generic
"resume tips" article, feedback on *their* actual sentences.

**Why this idea:** most AI resume tools either (a) rewrite the whole
document into generic corporate voice, or (b) give vague encouragement
("looks great!"). Neither teaches the person anything. Framing the output as
line-level redlines forces the model to be specific and gives the user
something they can directly act on, which is a better test of "AI
integration that solves something" than a chat box.

## Quick start

```bash
git clone <your-repo-url>
cd resume-coach
cp .env.example .env.local   # then paste in your own Gemini API key
npm install
npm run dev
```

Open http://localhost:3000. That's it — one command to install, one to run.

Get a free Gemini API key at https://aistudio.google.com/apikey.

## Architecture

```
app/
  page.tsx              Client component: form → loading/error/result states
  api/analyze/route.ts   Server route — the ONLY place the Gemini key is used
  layout.tsx, globals.css
components/
  DocumentForm.tsx       Accessible input form (tabs, textarea, optional JD field)
  AnalysisResult.tsx     Renders the structured feedback
  RedlineCard.tsx         The signature "redline" edit — strikethrough + rewrite
  ScoreStamp.tsx          Circular ink-stamp score badge
  LoadingState.tsx / ErrorState.tsx
lib/
  types.ts               Zod schemas shared by client and server — single source
                          of truth for the "Analysis" shape
  gemini.ts               Prompt construction, the Gemini API call, retries,
                          and response validation
  api-client.ts           Thin fetch wrapper the page uses to call /api/analyze
__tests__/                Vitest + Testing Library + jest-axe (axe-core)
```

**Why a server route instead of calling Gemini from the browser:** an API
key embedded in client-side JavaScript is visible to anyone who opens dev
tools, no matter how it's obfuscated. `app/api/analyze/route.ts` runs as a
serverless function; the key lives only in server environment variables
(`GEMINI_API_KEY`) and is never sent to the browser. The client only ever
talks to `/api/analyze`, which is one `fetch` in `lib/api-client.ts`.

## AI integration: how Gemini fits, and why

- **Model:** `gemini-2.5-flash` (configurable via `GEMINI_MODEL`) — fast and
  cheap enough for a synchronous request/response UI, which is the right
  trade-off here since this isn't a task that benefits from a slower,
  more expensive model.
- **Structured output, not free text.** The request sets
  `generationConfig.responseSchema` (Gemini's JSON-schema mode) so the model
  is constrained to return a specific shape: `overallScore`, `verdict`,
  `summary`, `strengths[]`, `weaknesses[]`, `atsKeywords`, and `redlines[]`
  (each with `original` / `revised` / `reason`). This is what makes the
  redline UI possible — the model can't just chat, it has to fill in a form.
- **The prompt** (`lib/gemini.ts` → `buildPrompt`) explicitly asks for a
  blunt, specific review, tells the model `original` must be copied verbatim
  from the source text (so the UI can show a real strikethrough of the
  user's own words, not a paraphrase), and folds in the optional job
  description so ATS keyword feedback is targeted rather than generic.
- **Validation, not trust.** Every response is parsed with a Zod schema
  (`AnalysisSchema` in `lib/types.ts`) before it's ever sent to the client.
  If the JSON doesn't match — wrong types, missing fields, model added
  commentary outside the JSON — it's treated as a failure, not silently
  passed through.

## Resilience & error handling

`analyzeDocument()` in `lib/gemini.ts`:

1. Calls Gemini with a 20-second timeout (`AbortController`).
2. Retries transient failures (HTTP 429/500/502/503/504, timeouts, network
   errors) up to twice with exponential backoff (500ms, 1000ms).
3. If the model *does* respond but the JSON is malformed or fails schema
   validation, it retries **once** with a stricter follow-up prompt
   ("return ONLY the JSON object") before giving up.
4. Anything left over becomes a typed error (`GeminiRequestError` /
   `GeminiParseError`) that the API route turns into a plain-English message
   — the UI never shows a raw stack trace or a silent blank state.

The API route additionally:
- Validates the request body with Zod (min/max text length, valid document
  type) and returns 400s with a specific message, not a generic failure.
- Applies a small in-memory rate limit (8 requests/minute per IP) so a
  runaway client can't burn through the shared API key.
- Returns a clear 500 if `GEMINI_API_KEY` isn't set, instead of a confusing
  crash.

The `ErrorState` component always offers a **Try again** button that replays
the exact same request.

## Testing evidence

```bash
npm test              # 18 tests, 4 suites
npm run test:coverage # adds a coverage table
```

Current results (see `TEST_OUTPUT.md` for the full captured run):

- **18/18 tests passing** across 4 suites:
  - `DocumentForm.test.tsx` — validation, tab switching, optional job-description field, submit states
  - `AnalysisResult.test.tsx` — renders score/verdict/summary, strengths/weaknesses, ATS keyword chips, redline cards
  - `gemini.test.ts` — the resilience logic: success path, retry-then-succeed on a transient 5xx, retry-then-succeed on malformed JSON, giving up correctly on a structurally-invalid response and on repeated 500s
  - `accessibility.test.tsx` — automated `axe-core` audits of every UI state (form, results, loading, error) with **zero violations**
- **Coverage:** 94% statements / 96% lines overall (100% on most components; `lib/types.ts` and `DocumentForm.tsx` are fully covered) — well above the ≥50% bar.

## Performance & accessibility

- **Accessibility approach:** real `<label>`s (visually hidden where the
  placeholder already communicates intent), `role="tablist"`/`aria-selected`
  on the document-type switcher, `aria-live="polite"` on the loading state,
  `role="alert"` on errors, a visible `:focus-visible` ring that is never
  suppressed, and `prefers-reduced-motion` is respected (the loading
  animation and rotate/transition effects are disabled for users who ask
  for reduced motion).
- **Automated audit:** `__tests__/accessibility.test.tsx` runs `axe-core`
  against every screen state in the test suite — 0 violations, checked into
  CI rather than a one-time manual click-through.
- **Color contrast:** every text color pair was checked against WCAG AA
  (4.5:1) by hand — all pass (ink-on-paper is 13.9:1; the lightest body
  text, graphite-on-paper, is 5.2:1). One graphical-only accent (the score
  ring's amber tone) was darkened after it measured below the 3:1 bar for
  non-text UI elements.
- **Lighthouse:** not run in this environment — this sandbox has no headless
  browser and no network path to a Lighthouse runner. **Before you submit,
  run it yourself** on the deployed URL (Chrome DevTools → Lighthouse, or
  `npx lighthouse <url> --view`) and record the scores in
  `DEPLOYMENT_CHECKLIST.md`. The app is a single lightweight page (no large
  images, self-hosted fonts, no client-side AI SDK bundle) so it should
  score well, but that's a claim worth verifying, not assuming.

## Known limitations & future improvements

- **Rate limiting is per-server-instance**, not global. On serverless
  platforms with multiple instances, a determined client could exceed 8
  req/min in aggregate. A production version should move this to Redis/
  Upstash or a platform-level rate limiter.
- **No persistence.** Nothing is saved — refreshing loses your analysis.
  Intentional for a privacy-sensitive first version (resumes contain PII),
  but a "save my last 3 reviews" feature (local-only, never server-side)
  would be a natural next step.
- **`original` text matching is exact-string.** If the model paraphrases
  instead of copying verbatim despite the prompt instruction, the redline
  still displays correctly (it's not doing DOM-level text search), but it's
  worth noting the UI doesn't currently verify the quoted original actually
  appears in the user's source text — a nice-to-have validation to add.
- **Single-model dependency.** There's no fallback if Gemini has an extended
  outage beyond the retry window. A future version could fall back to a
  second provider.
- **No file upload.** Paste-only by design (avoids PDF/DOCX parsing
  complexity and keeps the AI prompt clean), but it's a real friction point
  for someone who only has a PDF.
