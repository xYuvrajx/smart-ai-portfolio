import { streamText, formatDataStreamPart } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { aiConfig, personalInfo } from '@/config';
import { MODELS, runChain, describeStep, sec, allOutOfDailyQuota, type ChainModel, type Cooldowns } from './modelChain';
import { buildSystemPrompt, getBlogContext, getProjectsContext, getExperienceContext, getEducationContext, getHireContext } from './agentPrompt';

export const maxDuration = 60;

const thinkingByModel = new Map(MODELS.map((m) => [m.id, m.thinking]));

// the installed @ai-sdk/google (1.0) has no thinking option: it goes into the request body here
// a model that rejects it (400) gets the original request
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

const SLASH_COMMANDS = aiConfig.slashCommands;
const EASTER_EGGS = aiConfig.easterEggs;

const RATE_LIMIT_MESSAGE = "I'm getting a lot of requests right now. Please try again in a few seconds.";
const GENERIC_MESSAGE = "Something went wrong on my end. Please try again in a moment.";
const DAILY_LIMIT_MESSAGE = `I've hit my daily limit. Please try again later, or email ${personalInfo.firstName} at ${personalInfo.email}.`;

const MAX_MESSAGES = 20;
// the chat box allows 1,000 characters
const MAX_MESSAGE_CHARS = 4000;

type ChatMessage = { role: 'user' | 'assistant'; content: string };

// only user and assistant text reaches the model: a "system" message from a client would rewrite the rules
function sanitizeMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];
  const kept = raw
    .filter((m): m is ChatMessage =>
      !!m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim() !== '')
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_MESSAGE_CHARS) }));
  while (kept.length > 0 && kept[0].role !== 'user') kept.shift();
  return kept;
}

// in memory, per server instance
const cooldowns: Cooldowns = new Map();

function streamWithFallback(system: string, messages: ChatMessage[]) {
  const encoder = new TextEncoder();
  const visitor = new AbortController();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const attempt = async function* (model: ChainModel, signal: AbortSignal) {
        // maxRetries 0: a failure moves to the next model, not into the SDK's retries
        const result = streamText({
          model: google(model.id),
          system,
          messages,
          maxRetries: 0,
          abortSignal: signal,
        });
        let hasText = false;
        for await (const part of result.fullStream) {
          if (part.type === 'error') throw part.error;
          if (part.type === 'text-delta') {
            hasText = true;
            yield part.textDelta;
          }
          // a reply Gemini cut short ends like a finished one
          if (part.type === 'finish' && hasText && part.finishReason !== 'stop') throw new Error(`ended early: ${part.finishReason}`);
        }
      };

      const result = await runChain({
        attempt,
        emit: (text) => controller.enqueue(encoder.encode(formatDataStreamPart('text', text))),
        cooldowns,
        log: (line) => console.log(line),
        signal: visitor.signal,
      });
      if (visitor.signal.aborted) return;
      // debugging only, not shown in the chat: the "8:" line in DevTools > Network > api/chat
      const debug = {
        firstWord: result.ok ? sec(result.firstWordMs) : null,
        total: sec(result.totalMs),
        chain: result.steps.map(describeStep),
      };
      controller.enqueue(encoder.encode(formatDataStreamPart('message_annotations', [debug])));
      if (!result.ok) {
        // all out of daily quota: "try again in a few seconds" would be wrong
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
    // Stop, a closed tab or a lost connection
    cancel() {
      visitor.abort();
    },
  });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const cleanMessages = sanitizeMessages(body?.messages);
  const lastMessage = cleanMessages[cleanMessages.length - 1];

  if (!lastMessage || lastMessage.role !== 'user') {
    return Response.json(
      { error: "Invalid request: messages must end with a user message" },
      { status: 400 }
    );
  }

  const text = lastMessage.content.trim().toLowerCase();

  // easter eggs go out as a data-stream text part, useChat can't parse raw text ("No separator found")
  // Object.hasOwn, or a message like "constructor" would match
  if (Object.hasOwn(EASTER_EGGS, text)) {
    return new Response(formatDataStreamPart('text', EASTER_EGGS[text]), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "x-vercel-ai-data-stream": "v1",
      },
    });
  }

  if (Object.hasOwn(SLASH_COMMANDS, text)) {
    lastMessage.content = SLASH_COMMANDS[text].query;
  }

  let extraContext = '';

  // each block is added only for its own command, normal chats stay lean
  if (text === '/blog') extraContext += await getBlogContext();
  if (text === '/projects') extraContext += getProjectsContext();
  if (text === '/experience') extraContext += getExperienceContext();
  if (text === '/education') extraContext += getEducationContext();
  if (text === '/hire') extraContext += getHireContext();

  const stream = streamWithFallback(buildSystemPrompt(extraContext), cleanMessages);
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "x-vercel-ai-data-stream": "v1",
    },
  });
}
