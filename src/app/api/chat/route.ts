import { streamText, formatDataStreamPart } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { aiConfig, personalInfo } from '@/config';
import { MODELS, runChain, describeStep, sec, allOutOfDailyQuota, type ChainModel, type Cooldowns } from './modelChain';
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
const DAILY_LIMIT_MESSAGE = `I've hit my daily limit. Please try again later, or email ${personalInfo.firstName} at ${personalInfo.email}.`;

/** The latest messages sent to the model; older ones are dropped. */
const MAX_MESSAGES = 20;
/** Longest message kept, in characters (the chat box allows 1,000). */
const MAX_MESSAGE_CHARS = 4000;

type ChatMessage = { role: 'user' | 'assistant'; content: string };

/**
 * The conversation as the model may see it: only user and assistant messages
 * with text, the latest MAX_MESSAGES, each cut to MAX_MESSAGE_CHARS, starting
 * with a user message. Anything else a client sends (a "system" message that
 * would rewrite the rules, other shapes, a huge history) is dropped.
 */
function sanitizeMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];
  const kept = raw
    .filter((m): m is ChatMessage =>
      !!m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim() !== '')
    // Clean history of any previous error messages to prevent context pollution
    .filter((m) => m.role !== 'assistant' || !m.content.includes('An error occurred'))
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE_CHARS) }));
  while (kept.length > 0 && kept[0].role !== 'user') kept.shift();
  return kept;
}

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
      // For debugging only (not shown in the chat UI): the whole chain's time to
      // the first word and in total, and what every model did (the last line is
      // the model that answered). Sent at the end of the response stream as a
      // message annotation (the "8:" line; DevTools > Network > api/chat).
      const debug = {
        firstWord: result.ok ? sec(result.firstWordMs) : null,
        total: sec(result.totalMs),
        chain: result.steps.map(describeStep),
      };
      controller.enqueue(encoder.encode(formatDataStreamPart('message_annotations', [debug])));
      if (!result.ok) {
        // A reply that broke partway gets the generic message. Otherwise: if
        // every model is out of its daily quota, nothing can answer until the
        // reset, so say that (with his email) instead of "a few seconds"; if
        // any hit a quota or rate limit, say so; else the generic message.
        const message = result.midStream
          ? GENERIC_MESSAGE
          : allOutOfDailyQuota(cooldowns, Date.now())
            ? DAILY_LIMIT_MESSAGE
            : result.sawQuota
              ? RATE_LIMIT_MESSAGE
              : GENERIC_MESSAGE;
        controller.enqueue(encoder.encode(formatDataStreamPart('error', message)));
      }
      controller.close();
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const cleanMessages = sanitizeMessages(body?.messages);
    const lastMessage = cleanMessages[cleanMessages.length - 1];

    if (!lastMessage || lastMessage.role !== 'user') {
      return Response.json(
        { error: "Invalid request: messages must end with a user message" },
        { status: 400 }
      );
    }

    let currentMessageContent = lastMessage.content.trim();

    // Check for easter eggs — return as a data-stream text part (not raw text),
    // otherwise useChat can't parse it ("No separator found"). Object.hasOwn, so
    // a message like "constructor" isn't matched against Object's own properties.
    const easterEggKey = currentMessageContent.toLowerCase();
    if (Object.hasOwn(EASTER_EGGS, easterEggKey)) {
      return new Response(formatDataStreamPart('text', EASTER_EGGS[easterEggKey]), {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "x-vercel-ai-data-stream": "v1",
        },
      });
    }

    // Handle slash commands
    const commandMatch = currentMessageContent.toLowerCase();
    if (Object.hasOwn(SLASH_COMMANDS, commandMatch)) {
      currentMessageContent = SLASH_COMMANDS[commandMatch].query;
      // Replace the last message's content with the expanded slash command query
      lastMessage.content = currentMessageContent;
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
