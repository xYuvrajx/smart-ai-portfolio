# Gemini models available on this API key

All models that worked (✅) when probed on the free tier (2026-05-31):

**Chat models (usable):**
- `gemini-3.5-flash`
- `gemini-3-flash-preview`
- `gemini-2.5-flash`
- `gemini-3.1-flash-lite`
- `gemini-2.5-flash-lite`
- `gemini-flash-latest`, `gemini-flash-lite-latest` — aliases to newest

**Available but unused:**
- `gemma-4-31b-it`
- `gemma-4-26b-a4b-it` (no system-prompt support)
- `gemini-robotics-er-1.6-preview` (robotics)

## Fallback chain

Defined as `MODELS` in [`src/app/api/chat/route.ts`](../src/app/api/chat/route.ts) —
tried in order, falling through to the next on any error (e.g. quota):

```
gemini-3.5-flash → gemini-3-flash-preview → gemini-2.5-flash → gemini-3.1-flash-lite → gemini-2.5-flash-lite
```
