# Reflection

## What was hardest? Why?

Getting the AI integration to be genuinely reliable rather than
"works when I demo it." Gemini's structured-output mode (`responseSchema`)
handles most of the shape-correctness problem, but it doesn't guarantee the
model won't occasionally add stray text around the JSON, hit a transient
5xx, or time out. The hard part wasn't calling the API — it was deciding
*what to do* when it fails partway: retry silently? Fail loud? Retry with a
different prompt? I landed on a two-layer retry (network-level backoff,
then a single stricter-prompt retry for malformed JSON) because those are
genuinely different failure modes that need different fixes, and testing
that logic properly meant mocking `fetch` and fake-timering through the
backoff delays rather than just checking the happy path.

## What would I do differently next time?

I'd add the automated accessibility tests (`axe-core`) and the resilience
tests *before* writing the UI, not after. Writing `gemini.test.ts` after the
fact meant I was testing the implementation I'd already built rather than
letting the test cases shape the retry logic's design — a couple of the
edge cases (like "malformed JSON on the *second* attempt too") only
occurred to me while writing tests, and I had to double back. I'd also
budget time up front to actually run this against a live deployment with
Lighthouse rather than noting it as a to-do in the README — the sandbox I
built this in has no network path to a browser or Lighthouse runner, which
was a constraint I didn't anticipate until I hit it.

## One thing I learned that surprised me

How much of "AI integration done well" is actually just... rigorous API
client engineering — timeouts, typed errors, schema validation, retries
with backoff, rate limiting — and comparatively little of it is prompt
cleverness. The prompt itself is maybe 30 lines. The code that makes sure a
bad response never reaches the user is closer to 150. That ratio was the
opposite of what I expected going in.
