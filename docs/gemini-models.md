# Gemini models for the chatbot

Benchmarked on this API key's free tier on 2026-12-17 with the real chatbot
system prompt. "First word" is the time until the first streamed text. Latency
comes from runs sent one at a time: sending many requests at once made every
model, even the fast ones, take 45-60 s, so those runs were only used to judge
answer quality. Quality was scored against the portfolio data on six questions
(technical depth, working style, all projects, AlmaConnect impact, a question
whose answer isn't in the data, and an honest job-fit question).

| Model (thinking) | First word, avg | Full reply, avg | Reliability | Quality /5 | Notes |
|---|---|---|---|---|---|
| `gemini-4-hydrogen` (`thinkingBudget: 0`) | 6.4 s (3.1-12.1) | 7.7 s | 7/8 | 5 | Most complete and accurate; honest; nothing made up. Other thinking settings: 18 s at high, 503s or no reply at default/low/medium. |
| `gemini-3.8-flash` (low) | 3.9 s | 6.3 s | 1/4 | 4 | Accurate; often 503 "high demand". "minimal" not accepted. |
| `gemini-3.7-flash` (low) | 4.9 s | 6.7 s | 1/1 | 4 | Accurate; little data. |
| `gemini-3.6-flash` (minimal) | 4.6 s, 25-31 s under load | 6.0 s | 4/4 | 3.5 | Detailed but made up some facts. Not in the chain. |
| `gemini-3.1-flash-lite` (low) | 2.5 s (1.4-5.0) | 3.6 s | 8/8 | 3.5 | Clearly deeper than at minimal for ~1 s more; "high" adds nothing. A bit salesy. |
| `gemini-3.1-flash-lite` (minimal) | 1.4 s | 2.3 s | 8/8 | 3 | Thinner; once made up a GitHub link. |
| `gemini-3-flash-preview` (minimal) | ~1.4 s (one 22 s) | ~3.0 s | 6/6 | 3 | Some hype and wrong facts; skipped projects. |
| `gemini-3.5-flash-lite` (minimal) | 1.6 s | 4.6 s | 7/8 | 3 | Accurate but shallow. At low/high: 9.7-10.5 s and mostly 503s. |
| `gemini-2.5-flash` (`thinkingBudget: 0`) | 1.6 s | 2.1 s | 1/1 | 3 | Good coverage; once suggested a slash command that doesn't exist. |
| `gemini-2.5-flash-lite` (`thinkingBudget: 0`) | 1.4 s | 2.5 s | 1/1 | 2.5 | Short and thin. Not in the chain. |
| `gemini-3.5-flash` (minimal) | 23-60 s | | 0/1 | | Overloaded; was the primary before 2026-12-17. |
| `gemini-4-carbon`, `gemini-4-neon` | | | | | 429: no free quota on this key. |

Free tier: the Flash and Hydrogen models allow 20 requests a day each
(`GenerateRequestsPerDayPerProjectPerModel-FreeTier`) and 5 a minute; the
Flash-Lite models allow 500 a day and 15 a minute. The daily quota resets at
midnight Pacific time.

## How errors come back

| Error | Usual time to fail |
|---|---|
| 429 quota / rate limit | 0.2-0.8 s |
| 400 bad request (e.g. an unsupported thinking level) | 0.9-1.3 s |
| 404 model not found | 0.3 s |
| 503 "high demand" | 0.6-4.9 s, but 13-75 s when Google is overloaded |
| No reply at all | never; only a time limit ends it |

## What the chat route does

The order, limits and cooldowns are in
[`src/app/api/chat/modelChain.ts`](../src/app/api/chat/modelChain.ts):

```
gemini-4-hydrogen → gemini-3.8-flash → gemini-3.7-flash      (best: 6 s together)
  → gemini-3.1-flash-lite (low, 5 s) → gemini-3-flash-preview (2.5 s)
  → gemini-3.5-flash-lite (2.5 s) → gemini-2.5-flash (4 s)    (fast: own wait each)
```

- An error before the first word moves to the next model at once. Quota and
  bad-request errors take under a second, so they barely add to the wait.
- The three best models share 6 s from the start of the request. Each gets
  whatever is left; one isn't started with less than 3 s left. Once the time is
  used up, the route jumps to the fast models, so even on a bad day the first
  word comes after roughly 8-9 s.
- The same rules apply to the fast models: any error moves on at once, and each
  has its own wait for the first word, set from its measured speed. 3.1
  Flash-Lite gets 5 s (its good answers took 1.4-5.0 s); 3 Flash and 3.5
  Flash-Lite get 2.5 s (usually 1.0-1.8 s); 2.5 Flash, last in line, gets 4 s.
  A model cut off for being slow is skipped for 2 min, so the waits leave room
  for each model's normal range.
- The last model left to try (the end of the chain, or the only one not being
  skipped) gets at least 10 s: there's nothing to switch to, so cutting it off
  early would only show an error. If every model is slow, the visitor waits at
  most about 26 s (6 + 5 + 2.5 + 2.5 + 10) before a "try again" message.
- A failed model is skipped on later messages:
  - **Daily quota** (`...PerDay...` in the 429 error): until 5 min after the
    next midnight Pacific time, when Google resets daily quotas. It isn't
    re-checked before then. If the error comes within an hour after a reset
    (Google may not have applied it yet), it's retried after 15 min instead.
  - Per-minute limit: as long as the error's `retryDelay` says (or 1 min).
  - Overload or no first word in time: 2 min. Bad request: 30 min.
  - If every model is being skipped, the short-lived ones are retried, but
    daily-quota ones never are; if all are out of daily quota the visitor is
    told at once that the chat has hit its daily limit, with his email.
  - This is kept in memory per server instance, so a fresh instance (a restart
    or a new Vercel instance) tries every model again; a quota error comes back
    in well under a second. A model that is out of quota but hangs instead of
    returning a 429 can only be treated as slow (skipped for 2 min).
- Once text has been sent the route can't switch models; a reply that breaks
  partway ends with a short error message.
- Each model gets a thinking setting (`thinkingLevel` for 3.x Flash and
  Flash-Lite, `thinkingBudget` for Hydrogen and 2.5). The installed
  `@ai-sdk/google` 1.0 has no option for this, so the route adds it to the
  request body; a model that rejects it gets the original request.

## Re-checking

Free-tier quotas and model load change often. To re-check: list the models the
key can call (`GET https://generativelanguage.googleapis.com/v1beta/models`),
time them one request at a time with the real prompt, and compare limits on the
AI Studio "Rate Limit" page.

## Debugging in production

Each `/api/chat` response ends with a message annotation (the `8:` line; see
DevTools > Network > `api/chat` > Response) that the chat UI doesn't show.
`firstWord` and `total` are measured from the start of the request, across the
whole chain; each model's line has that model's own times, and the last line is
the model that answered:

```
8:[{"firstWord":"1.4s","total":"2.6s","chain":[
  "gemini-4-hydrogen (budget 0): 429 daily-quota after 0.3s",
  "gemini-3.8-flash (low): skipped (daily-quota, 17h 50m left)",
  "gemini-3.7-flash (low): skipped (no time left)",
  "gemini-3.1-flash-lite (low): answered, first word 1.0s, done 2.2s"]}]
```

Server logs (Vercel) have the same, with Google's error messages.
