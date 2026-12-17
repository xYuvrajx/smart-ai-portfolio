# Gemini models for the chatbot

Benchmarked on this API key's free tier on 2026-12-17, using the real chatbot
system prompt (about 4.8K tokens) and a short question. "First text" is the time
until the first streamed word.

| Model | Thinking | First text | Free tier limits | Notes |
|---|---|---|---|---|
| `gemini-3.8-flash` | low ("minimal" not accepted) | 3.9 s; often 503 "high demand" or over 6 s | 5/min, 20/day | 1st: the best answers when it's available. |
| `gemini-3-flash-preview` | minimal | ~1.3-1.7 s | 5/min, 20/day | 2nd: fuller answers, quick. |
| `gemini-3.1-flash-lite` | minimal | ~1.2 s | 15/min, 500/day | 3rd: accurate, well-structured answers; the most quota. |
| `gemini-3.5-flash-lite` | minimal | ~4.5 s | 15/min, 500/day | 4th: second 500/day pool. |
| `gemini-2.5-flash` | off (`thinkingBudget: 0`) | ~1.6 s | low | 5th: safety net. |
| `gemini-2.5-flash-lite` | off (`thinkingBudget: 0`) | ~1.4 s | 10/min, 20/day | Not in the chain. |
| `gemini-3.6-flash` | minimal | ~4.6 s | 5/min, 20/day | Not in the chain. |
| `gemini-3.5-flash` | minimal | 23-60 s, 503 "high demand" | | Was the primary; removed. |
| `gemini-4-hydrogen` | low ("minimal" not accepted) | 6.2 s first, 29 s total | 5/min, 20/day | Good answers, far too slow. |
| `gemini-4-carbon`, `gemini-4-neon` | | 429 | 0 | No free quota. |
| `gemma-4-31b-it`, `gemma-4-26b-a4b-it` | | not tested | 30/min, 14.4K/day, 16K tokens/min | The tokens/min cap allows only a few chats a minute. |

## Why the chatbot was slow

Gemini 2.5/3.x models think before answering unless the request limits it, and
the old primary (`gemini-3.5-flash`) was overloaded. A reply took 38-48 s, and
"high demand" errors were retried on the same model.

## What the chat route does now

`MODELS` in [`src/app/api/chat/route.ts`](../src/app/api/chat/route.ts):

```
gemini-3.8-flash → gemini-3-flash-preview → gemini-3.1-flash-lite → gemini-3.5-flash-lite → gemini-2.5-flash
```

Ordered for answer quality first, within a time limit. The two Flash models
have only 20 requests/day each, so the Flash-Lite models (500/day each) carry
the rest of the day's traffic.

- Each model gets a thinking cap (`thinkingLevel` for 3.x, `thinkingBudget: 0`
  for 2.5). The installed `@ai-sdk/google` 1.0 has no option for this, so the
  route adds it to the request body; a model that rejects it gets the original
  request.
- Any failure before the first text (quota, overload, an error) moves straight
  to the next model, and a model that sends no text within 6 s is skipped.
- A model that just failed is skipped for a while (10 min after a quota error,
  2 min otherwise), so an overloaded model doesn't slow down every message.
  This is kept in memory per server instance.

## Re-checking

Free-tier quotas and model load change often. To re-check: list the models the
key can call (`GET https://generativelanguage.googleapis.com/v1beta/models`), time
a few with the real prompt, and compare limits on the AI Studio "Rate Limit" page.
