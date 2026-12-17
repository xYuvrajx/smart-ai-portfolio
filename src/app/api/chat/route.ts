import { streamText, formatDataStreamPart } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { aiConfig } from '@/config';
import { MODELS, runChain, describeStep, sec, type ChainModel, type Cooldowns } from './modelChain';
import { buildSystemPrompt, getBlogContext, getProjectsContext, getExperienceContext, getEducationContext, getHireContext } from './agentPrompt';

// The model order, wait limits and per-error cooldowns live in modelChain.ts.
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

// Models that failed recently are skipped on later messages (until the daily
// quota resets, or for a short while after other errors; see modelChain.ts).
// Kept in memory per server instance.
const cooldowns: Cooldowns = new Map();

// Streams the reply from the first model in the chain that answers in time.
function streamWithFallback(system: string, messages: unknown) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const attempt = async function* (model: ChainModel, signal: AbortSignal) {
        // maxRetries: 0 — a failure moves to the next model instead of the SDK's retries.
        const result = streamText({
          model: google(model.id),
          system,
          messages: messages as never,
          maxRetries: 0,
          abortSignal: signal,
        });
        for await (const part of result.fullStream) {
          if (part.type === 'error') throw part.error;
          if (part.type === 'text-delta') yield part.textDelta;
        }
      };

      const result = await runChain({
        attempt,
        emit: (text) => controller.enqueue(encoder.encode(formatDataStreamPart('text', text))),
        cooldowns,
        log: (line) => console.log(line),
      });
      // For debugging only (not shown in the chat UI): which model answered, the
      // whole chain's time to the first word and to the end of the stream, and
      // what every model did. Sent at the end of the response stream as a message
      // annotation (the "8:" line; DevTools > Network > api/chat).
      const debug = {
        model: result.ok ? result.modelId : null,
        firstWord: result.ok ? sec(result.firstWordMs) : null,
        streamDone: sec(result.totalMs),
        chain: result.steps.map(describeStep),
      };
      controller.enqueue(encoder.encode(formatDataStreamPart('message_annotations', [debug])));
      if (!result.ok) {
        // If every model failed before answering and any hit a quota, say so;
        // otherwise (including a reply that broke partway) use the generic message.
        const message = !result.midStream && result.sawQuota ? RATE_LIMIT_MESSAGE : GENERIC_MESSAGE;
        controller.enqueue(encoder.encode(formatDataStreamPart('error', message)));
      }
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
