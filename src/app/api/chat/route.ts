import { streamText, formatDataStreamPart } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { aiConfig } from '@/config';
import { buildSystemPrompt, getBlogContext, getProjectsContext, getExperienceContext, getEducationContext, getHireContext } from './agentPrompt';

// Fallback chain, benchmarked on this key with the real system prompt
// (2026-12-17, see docs/gemini-models.md). Ordered for answer quality first,
// within a time limit: the bigger Flash models give fuller answers but have
// small free quotas and are often overloaded, so the Flash-Lite models (500
// requests/day each) back them up. Any error before the first text (quota,
// overload, timeout) moves straight on to the next model.
//
// `thinking` caps how long each model reasons first: Gemini 2.5/3.x models think
// by default, which can delay the first token by 30 s or more. 3.8 Flash doesn't
// accept "minimal".
type ThinkingConfig = { thinkingLevel: 'minimal' | 'low' } | { thinkingBudget: number };

const MODELS: { id: string; thinking: ThinkingConfig }[] = [
  // Best answers; ~4 s to first text when not overloaded; 5/min, 20/day.
  { id: 'gemini-3.8-flash', thinking: { thinkingLevel: 'low' } },
  // Fuller answers at ~1.3 s; 5/min, 20/day.
  { id: 'gemini-3-flash-preview', thinking: { thinkingLevel: 'minimal' } },
  // ~1.2 s; the most free quota (15/min, 500/day).
  { id: 'gemini-3.1-flash-lite', thinking: { thinkingLevel: 'minimal' } },
  // Separate 15/min, 500/day pool; ~4.5 s.
  { id: 'gemini-3.5-flash-lite', thinking: { thinkingLevel: 'minimal' } },
  { id: 'gemini-2.5-flash', thinking: { thinkingBudget: 0 } },
];

// A model that hasn't sent any text by now is skipped.
const FIRST_TEXT_TIMEOUT_MS = 6_000;

// After a model fails (quota, overload, too slow), skip it for a while so every
// message doesn't pay the same wait again. Kept in memory per server instance.
const COOLDOWN_MS = { quota: 10 * 60_000, other: 2 * 60_000 };
const cooldownUntil = new Map<string, number>();

const thinkingByModel = new Map(MODELS.map((m) => [m.id, m.thinking]));

// The installed @ai-sdk/google (1.0) has no thinking option, so the setting is
// added to the request body here. A model that rejects it (400) gets the
// original request instead.
const geminiFetch: typeof fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const modelId = url.match(/models\/([^:/]+):/)?.[1] ?? '';
  const thinkingConfig = thinkingByModel.get(modelId);
  if (!thinkingConfig || typeof init?.body !== 'string') return fetch(input, init);

  const body = JSON.parse(init.body);
  body.generationConfig = { ...body.generationConfig, thinkingConfig };
  const res = await fetch(input, { ...init, body: JSON.stringify(body) });
  return res.status === 400 ? fetch(input, init) : res;
};

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  fetch: geminiFetch,
});

// Get slash commands and easter eggs from config
const SLASH_COMMANDS = aiConfig.slashCommands;
const EASTER_EGGS = aiConfig.easterEggs;

const RATE_LIMIT_MESSAGE = "I'm getting a lot of requests right now — please try again in a few seconds.";
const GENERIC_MESSAGE = "Something went wrong on my end. Please try again in a moment.";

function isQuotaError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /quota|rate.?limit|exceeded|429/i.test(message);
}

function friendlyError(error: unknown): string {
  return isQuotaError(error) ? RATE_LIMIT_MESSAGE : GENERIC_MESSAGE;
}

// Stream the first model that responds. Before any text is sent, every failure
// (quota, "high demand" overload, no text within FIRST_TEXT_TIMEOUT_MS) moves on
// to the next model at once and puts the failed model on a short cooldown:
// retrying an overloaded model is what used to make replies take 30-50 s. Once a
// model has produced text we can't switch, so we end gracefully.
function streamWithFallback(system: string, messages: unknown) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let lastError: unknown;
      let sawQuota = false;
      // Models not cooling down, in order; if all are, try them all anyway.
      const now = Date.now();
      const ready = MODELS.filter((m) => (cooldownUntil.get(m.id) ?? 0) <= now);
      for (const { id: modelId } of ready.length > 0 ? ready : MODELS) {
        const abort = new AbortController();
        const timer = setTimeout(
          () => abort.abort(new Error(`no text within ${FIRST_TEXT_TIMEOUT_MS} ms`)),
          FIRST_TEXT_TIMEOUT_MS,
        );
        // maxRetries: 0 — failures go to the next model instead of the SDK's retries.
        const result = streamText({
          model: google(modelId),
          system,
          messages: messages as never,
          maxRetries: 0,
          abortSignal: abort.signal,
        });
        let started = false;
        try {
          for await (const part of result.fullStream) {
            if (part.type === 'error') throw part.error;
            if (part.type === 'text-delta') {
              if (!started) clearTimeout(timer);
              controller.enqueue(encoder.encode(formatDataStreamPart('text', part.textDelta)));
              started = true;
            }
          }
          if (!started) throw abort.signal.reason ?? new Error('empty response');
          controller.close();
          cooldownUntil.delete(modelId);
          console.log(`✅ [chat] model "${modelId}" streamed successfully`);
          return;
        } catch (err) {
          const error = abort.signal.aborted && !started ? abort.signal.reason : err;
          lastError = error;
          console.error(`❌ [chat] model "${modelId}" failed:`, error instanceof Error ? error.message : error);
          if (started) {
            // Already streamed partial output — can't switch models now.
            controller.enqueue(encoder.encode(formatDataStreamPart('error', friendlyError(error))));
            controller.close();
            return;
          }
          const quota = isQuotaError(error);
          if (quota) sawQuota = true;
          cooldownUntil.set(modelId, Date.now() + (quota ? COOLDOWN_MS.quota : COOLDOWN_MS.other));
        } finally {
          clearTimeout(timer);
        }
      }
      // Every model failed before producing output. Exhausting the whole chain
      // almost always means quota, so prefer the rate-limit message if any model
      // hit quota; the generic message is the true last resort.
      const message = sawQuota ? RATE_LIMIT_MESSAGE : friendlyError(lastError);
      controller.enqueue(encoder.encode(formatDataStreamPart('error', message)));
      controller.close();
    },
  });
}

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return Response.json(
        { error: "Invalid request: messages array is required" },
        { status: 400 }
      );
    }

    // Clean history of any previous error messages to prevent context pollution
    const cleanMessages = messages.filter((m: any) =>
      m.role !== 'assistant' || !m.content.includes('An error occurred')
    );

    if (cleanMessages.length === 0) {
      return Response.json(
        { error: "Invalid request: messages array is empty after cleaning" },
        { status: 400 }
      );
    }

    let currentMessageContent = cleanMessages[cleanMessages.length - 1].content.trim();

    // Check for easter eggs — return as a data-stream text part (not raw text),
    // otherwise useChat can't parse it ("No separator found").
    const easterEggKey = currentMessageContent.toLowerCase();
    if (EASTER_EGGS[easterEggKey]) {
      return new Response(formatDataStreamPart('text', EASTER_EGGS[easterEggKey]), {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "x-vercel-ai-data-stream": "v1",
        },
      });
    }

    // Handle slash commands
    const commandMatch = currentMessageContent.toLowerCase();
    if (SLASH_COMMANDS[commandMatch]) {
      currentMessageContent = SLASH_COMMANDS[commandMatch].query;
      // Replace the last message's content with the expanded slash command query
      messages[messages.length - 1].content = currentMessageContent;
    }

    // Request-specific context appended after the static portfolio block.
    // Accumulate per-source blocks here so new context sources can be added later.
    let extraContext = '';

    // Each block is injected only for its command, so normal chats stay lean.
    if (commandMatch === '/blog') extraContext += await getBlogContext();
    if (commandMatch === '/projects') extraContext += getProjectsContext();
    if (commandMatch === '/experience') extraContext += getExperienceContext();
    if (commandMatch === '/education') extraContext += getEducationContext();
    if (commandMatch === '/hire') extraContext += getHireContext();

    const stream = streamWithFallback(buildSystemPrompt(extraContext), cleanMessages);
    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "x-vercel-ai-data-stream": "v1",
      },
    });
  } catch (error: any) {
    console.error("❌ Chat API error:", error);
    return Response.json(
      {
        error: "Chat processing failed",
        details: error?.message || "Unknown error occurred",
      },
      { status: 500 }
    );
  }
}
