import { streamText, formatDataStreamPart } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { aiConfig } from '@/config';
import { buildSystemPrompt, getBlogContext, getProjectsContext, getExperienceContext, getEducationContext, getHireContext } from './agentPrompt';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

// Fallback chain — models verified available on this API key (probed 2026-05-31).
// Tried in order; on a model error (e.g. a 429 quota hit) we fall through to the
// next. Each model has its own daily free quota, so the chain also stacks free
// capacity. Excludes the 2.0 and Pro families (no free quota on this key).
const MODELS = [
  'gemini-3.5-flash',        // primary — newest stable flash
  'gemini-3-flash-preview',  // newest preview (tight 20/day free quota)
  'gemini-2.5-flash',        // reliable stable flash
  'gemini-3.1-flash-lite',   // fast & cheap, higher quota
  'gemini-2.5-flash-lite',   // final guaranteed-working safety net
];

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

// Retries per model for transient (non-quota) errors before falling through.
const MAX_RETRIES = 2;

// Stream the first model that responds. Failure policy (before any text is sent):
//  - Quota error (429): fall through to the next model immediately — retrying an
//    exhausted model can't succeed, and we want responses to stay fast.
//  - Any other (transient) error: retry the SAME model up to MAX_RETRIES, so a
//    blip doesn't bump us off the best model, then fall through if still failing.
// Once a model has produced text we can't switch, so we end gracefully.
function streamWithFallback(system: string, messages: unknown) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let lastError: unknown;
      let sawQuota = false;
      for (const modelId of MODELS) {
        // maxRetries: 0 — the SDK treats 429 as retryable; we handle retries
        // ourselves so quota fails over instantly and only transient errors retry.
        for (let attempt = 0; ; attempt++) {
          const result = streamText({ model: google(modelId), system, messages: messages as never, maxRetries: 0 });
          let started = false;
          try {
            for await (const part of result.fullStream) {
              if (part.type === 'error') throw part.error;
              if (part.type === 'text-delta') {
                controller.enqueue(encoder.encode(formatDataStreamPart('text', part.textDelta)));
                started = true;
              }
            }
            controller.close();
            console.log(`✅ [chat] model "${modelId}" streamed successfully \n`)
            return; // streamed successfully end-to-end
          } catch (err) {
            lastError = err;
            console.error(`❌ [chat] model "${modelId}" attempt ${attempt + 1} failed:`, err instanceof Error ? err.message : err);
            if (started) {
              // Already streamed partial output — can't retry or switch now.
              controller.enqueue(encoder.encode(formatDataStreamPart('error', friendlyError(err))));
              controller.close();
              return;
            }
            if (isQuotaError(err)) {
              sawQuota = true;
              break; // quota → next model immediately, no retry
            }
            if (attempt < MAX_RETRIES) {
              await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
              continue; // transient error → retry the same (best available) model
            }
            break; // out of retries for this model → next model
          }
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
