// Model fallback chain for the chatbot. No imports, so it can be tested on its own.
//
// Models are tried in priority order. A model that fails fast (quota, rate
// limit, bad request, a quick "high demand") hands over to the next one at
// once. The three best models are slower, so together they get a fixed time
// budget; once it's used up the chain jumps to the fast models, which each get
// their own short wait. Benchmarks: docs/gemini-models.md.

export type ThinkingConfig = { thinkingLevel: 'minimal' | 'low' | 'high' } | { thinkingBudget: number };

export interface ChainModel {
  id: string;
  thinking: ThinkingConfig;
  /** best: slower, better answers; together they get LIMITS.bestPhaseMs. fast: each gets its own wait. */
  tier: 'best' | 'fast';
  /** Fast models only: how long to wait for the first word (default LIMITS.fastWaitMs). */
  waitMs?: number;
}

export const MODELS: ChainModel[] = [
  { id: 'gemini-4-hydrogen', thinking: { thinkingBudget: 0 }, tier: 'best' },
  { id: 'gemini-3.8-flash', thinking: { thinkingLevel: 'low' }, tier: 'best' },
  { id: 'gemini-3.7-flash', thinking: { thinkingLevel: 'low' }, tier: 'best' },
  // Fast-model waits come from measured first-word times (docs/gemini-models.md).
  // A model cut off for being slow is also skipped for 2 min, so the limits
  // leave room for the model's normal range rather than only its median.
  // 1.4-5.0 s; the best fast answers, so it gets the most time.
  { id: 'gemini-3.1-flash-lite', thinking: { thinkingLevel: 'low' }, tier: 'fast', waitMs: 5_000 },
  // Usually 1.3-1.8 s; slower than that means it has stalled.
  { id: 'gemini-3-flash-preview', thinking: { thinkingLevel: 'minimal' }, tier: 'fast', waitMs: 2_500 },
  // 1.0-1.6 s, or 3.5 s and more when it's struggling.
  { id: 'gemini-3.5-flash-lite', thinking: { thinkingLevel: 'minimal' }, tier: 'fast', waitMs: 2_500 },
  // Last in line: cutting it early only means an error message instead of an answer.
  { id: 'gemini-2.5-flash', thinking: { thinkingBudget: 0 }, tier: 'fast', waitMs: 4_000 },
];

export interface ChainLimits {
  /** Total time, from the start of the request, the best models may use before the first word. */
  bestPhaseMs: number;
  /** Don't start another best model with less than this left of the best phase. */
  minBestTryMs: number;
  /** How long a fast model without its own waitMs gets to send its first word. */
  fastWaitMs: number;
  /**
   * The last model left to try gets at least this long: there's nothing to
   * switch to, so cutting it off early would only show an error.
   */
  lastResortWaitMs: number;
}

export const LIMITS: ChainLimits = { bestPhaseMs: 6_000, minBestTryMs: 3_000, fastWaitMs: 5_000, lastResortWaitMs: 10_000 };

export type FailureKind = 'daily-quota' | 'rate-limit' | 'overloaded' | 'bad-request' | 'slow' | 'other';

// How long a failed model is skipped on later messages. Daily-quota errors
// are handled by dailyQuotaCooldownMs instead: the model can't answer again
// until the quota resets, so it isn't re-checked before then.
export const COOLDOWN_MS: Record<Exclude<FailureKind, 'daily-quota'>, number> = {
  'rate-limit': 60_000, // used when the error has no retryDelay
  overloaded: 2 * 60_000,
  slow: 2 * 60_000,
  'bad-request': 30 * 60_000,
  other: 2 * 60_000,
};

/** Models skipped on later messages, until when, and why. */
export type Cooldowns = Map<string, { until: number; kind: FailureKind }>;

/** Milliseconds since the last midnight in Pacific time, when daily quotas reset. */
export function msSincePacificMidnight(now: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hourCycle: 'h23',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(now));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return (get('hour') * 3600 + get('minute') * 60 + get('second')) * 1000 + (now % 1000);
}

const DAY_MS = 24 * 60 * 60_000;
const AFTER_RESET_MS = 5 * 60_000; // retry a little after midnight, not on the stroke of it
const JUST_RESET_WINDOW_MS = 60 * 60_000;
const JUST_RESET_RETRY_MS = 15 * 60_000;

/**
 * How long to skip a model after a daily-quota error. Daily ("requests per
 * day") quotas reset at midnight Pacific time (ai.google.dev/gemini-api/docs/rate-limits),
 * so the model is skipped until a few minutes after that. Within the first hour
 * after a reset, the error may only mean Google hasn't applied the reset yet, so
 * it is retried after 15 min instead of a whole day. (On the two daylight-saving
 * change days a year the wait can be off by up to an hour.)
 */
export function dailyQuotaCooldownMs(now: number): number {
  const sinceReset = msSincePacificMidnight(now);
  if (sinceReset < JUST_RESET_WINDOW_MS) return JUST_RESET_RETRY_MS;
  return DAY_MS - sinceReset + AFTER_RESET_MS;
}

/** A model that sent no text within its wait limit. */
export class SlowModelError extends Error {
  constructor(modelId: string, waitedMs: number) {
    super(`${modelId}: no text within ${waitedMs} ms`);
    this.name = 'SlowModelError';
  }
}

export function classifyError(error: unknown): { kind: FailureKind; retryAfterMs?: number } {
  if (error instanceof SlowModelError) return { kind: 'slow' };
  const e = (error ?? {}) as { statusCode?: number; responseBody?: string; message?: string };
  const status = e.statusCode;
  const text = `${e.responseBody ?? ''} ${e.message ?? String(error)}`;
  if (status === 429 || /quota|rate.?limit|RESOURCE_EXHAUSTED/i.test(text)) {
    if (/PerDay/i.test(text)) return { kind: 'daily-quota' };
    const delay = text.match(/"retryDelay":\s*"(\d+(?:\.\d+)?)s"/);
    return { kind: 'rate-limit', retryAfterMs: delay ? Math.ceil(Number(delay[1]) * 1000) : undefined };
  }
  if (status === 503 || /high demand|overloaded|UNAVAILABLE/i.test(text)) return { kind: 'overloaded' };
  if (status === 400 || status === 404) return { kind: 'bad-request' };
  return { kind: 'other' };
}

/** Streams one model's text. Yields text pieces; throws on any error. */
export type Attempt = (model: ChainModel, signal: AbortSignal) => AsyncIterable<string>;

export type ChainResult =
  | { ok: true; modelId: string }
  | { ok: false; error: unknown; midStream: boolean; sawQuota: boolean };

export async function runChain(opts: {
  attempt: Attempt;
  emit: (text: string) => void;
  cooldowns: Cooldowns;
  models?: ChainModel[];
  limits?: ChainLimits;
  now?: () => number;
  log?: (line: string) => void;
  /** Called once, right after the first text goes out: which model is answering. */
  onAnswering?: (info: { modelId: string; firstWordMs: number }) => void;
}): Promise<ChainResult> {
  const { attempt, emit, cooldowns, models = MODELS, limits = LIMITS, now = Date.now, log = () => {}, onAnswering } = opts;
  const start = now();
  // Models not cooling down, in priority order.
  let queue = models.filter((m) => (cooldowns.get(m.id)?.until ?? 0) <= start);
  const skipped = models.filter((m) => !queue.includes(m));
  if (skipped.length > 0) {
    const why = skipped.map((m) => {
      const c = cooldowns.get(m.id)!;
      return `${m.id} (${c.kind}, ${Math.ceil((c.until - start) / 60_000)} min left)`;
    });
    log(`⏭️ [chat] skipping: ${why.join(', ')}`);
  }
  if (queue.length === 0) {
    // Everything is cooling down. Retry the models skipped for short-lived
    // problems, but never the ones out of daily quota: they can't answer yet.
    queue = models.filter((m) => cooldowns.get(m.id)?.kind !== 'daily-quota');
    if (queue.length === 0) {
      log('❌ [chat] every model is out of daily quota until the reset');
      return { ok: false, error: new Error('every model is out of daily quota'), midStream: false, sawQuota: true };
    }
  }
  let lastError: unknown = new Error('no model available');
  let sawQuota = false;

  for (const [i, model] of queue.entries()) {
    const elapsed = now() - start;
    const isLast = i === queue.length - 1;
    let waitMs = model.waitMs ?? limits.fastWaitMs;
    if (model.tier === 'best') {
      const left = limits.bestPhaseMs - elapsed;
      if (left < limits.minBestTryMs && !isLast) {
        log(`⏭️ [chat] skip "${model.id}": ${elapsed} ms gone, too little time left for a slower model`);
        continue;
      }
      waitMs = left;
    }
    if (isLast) waitMs = Math.max(waitMs, limits.lastResortWaitMs);

    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(new SlowModelError(model.id, waitMs)), waitMs);
    const t0 = now();
    let started = false;
    try {
      for await (const text of attempt(model, abort.signal)) {
        if (!text) continue;
        const first = !started;
        if (first) {
          clearTimeout(timer);
          started = true;
          log(`✅ [chat] "${model.id}" first text after ${now() - t0} ms (${now() - start} ms since request)`);
        }
        emit(text);
        if (first) onAnswering?.({ modelId: model.id, firstWordMs: now() - start });
      }
      if (!started) throw abort.signal.aborted ? abort.signal.reason : new Error('empty response');
      cooldowns.delete(model.id);
      return { ok: true, modelId: model.id };
    } catch (err) {
      const error = abort.signal.aborted && !started ? abort.signal.reason : err;
      if (started) {
        // Text already went out; switching models now would mix two answers.
        log(`❌ [chat] "${model.id}" broke mid-answer: ${error instanceof Error ? error.message : String(error)}`);
        return { ok: false, error, midStream: true, sawQuota };
      }
      const { kind, retryAfterMs } = classifyError(error);
      if (kind === 'daily-quota' || kind === 'rate-limit') sawQuota = true;
      const skipMs = kind === 'daily-quota' ? dailyQuotaCooldownMs(now()) : (retryAfterMs ?? COOLDOWN_MS[kind]);
      cooldowns.set(model.id, { until: now() + skipMs, kind });
      lastError = error;
      log(
        `❌ [chat] "${model.id}" ${kind} after ${now() - t0} ms, skipped for ${Math.ceil(skipMs / 60_000)} min: ` +
          (error instanceof Error ? error.message : String(error)).slice(0, 100),
      );
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, error: lastError, midStream: false, sawQuota };
}
