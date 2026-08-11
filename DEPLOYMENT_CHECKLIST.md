# Deployment Checklist — The Redline

Fill in the blanks marked `[ ]` as you actually deploy; don't check a box
you haven't done.

## Pre-deploy

- [x] `npm run build` succeeds locally with no errors
- [x] `npx tsc --noEmit` passes with no type errors
- [x] `npx eslint .` passes with no errors
- [x] `npm test` — 18/18 tests passing (see `TEST_OUTPUT.md`)
- [x] `.env.local` is git-ignored (`.env*` is in `.gitignore` by default from
      `create-next-app`) — confirm your real key never gets committed:
      `git check-ignore -v .env.local` should print a match.
- [x] `.env.example` committed instead, with a placeholder key
- [ ] Rotate/regenerate the Gemini API key if it was ever pasted anywhere
      outside your own `.env.local` (e.g. into a chat tool) before going live

## Deploy (Vercel — recommended for Next.js)

1. Push this repo to GitHub.
2. Go to https://vercel.com/new and import the repo.
3. In **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your key
   - `GEMINI_MODEL` = `gemini-2.5-flash`
4. Deploy. Vercel builds with `next build` and serves `/api/analyze` as a
   serverless function automatically — no extra config needed.
5. [ ] Record the live URL here and in `README.md`: `______________________`

_(Netlify and AWS Amplify both support Next.js API routes too, if you'd
rather use one of those — the env var step is the same.)_

## Post-deploy verification

- [ ] Load the live URL, paste a real (or dummy) résumé, and confirm you get
      back a score and redlines — not a mock/placeholder response
- [ ] Trigger an error state on purpose (e.g. paste text with the network
      tab throttled to "Offline" mid-request) and confirm `ErrorState`
      renders with a working **Try again** button instead of a blank page
      or crash
- [ ] Run Lighthouse against the **live** URL (Chrome DevTools → Lighthouse,
      or `npx lighthouse <url> --view`) on both mobile and desktop presets.
      Record scores here:
      - Performance: `___` / Accessibility: `___` / Best Practices: `___` / SEO: `___`
- [ ] Run an accessibility scan against the live page with the WAVE browser
      extension or `axe DevTools` extension, in addition to the automated
      `axe-core` unit tests already in the repo, and note any findings here

## How it fails safely

- If `GEMINI_API_KEY` is missing on the server, the API returns a clear 500
  with an actionable message instead of an unhandled exception.
- If Gemini is down or rate-limiting, the client shows `ErrorState` with a
  human-readable message and a retry button — never a blank screen, a raw
  error object, or an infinite spinner (the request has a 20s timeout).
- If the model returns malformed JSON, the server retries once with a
  stricter prompt before giving up — the client never receives partial or
  invalid data to render.
- Client-side input validation (min/max length) prevents empty or
  oversized submissions from ever reaching the API.

## Rollback plan

This is a single stateless Next.js app with no database — rollback is just
redeploying the previous commit:

- **Vercel:** Project → Deployments → find the last known-good deployment →
  "Promote to Production" (instant, no rebuild needed).
- **Manual/other host:** `git revert` the bad commit and push, or redeploy
  from the previous tag.

## Monitoring

- Minimum viable: Vercel's built-in function logs (Project → Logs) surface
  the `console.error` calls already in `app/api/analyze/route.ts` for
  Gemini failures, parse errors, and rate-limit hits.
- Next step for a real production version: pipe those into a structured
  logger (e.g. Axiom, Better Stack) and add an uptime check against
  `/api/analyze` with a small canned request.
