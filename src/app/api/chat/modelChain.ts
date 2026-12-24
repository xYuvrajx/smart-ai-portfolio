// model fallback chain for the chatbot (no imports, testable on its own)
// tried in order: the three best models share one time budget, then each fast one gets its own wait
// benchmarks: docs/gemini-models.md

export type ThinkingConfig = { thinkingLevel: 'minimal' | 'low' | 'high' } | { thinkingBudget: number };

export interface ChainModel {
  id: string;
  thinking: ThinkingConfig;
  tier: 'best' | 'fast';
  // first-word wait, fast models only (default LIMITS.fastWaitMs)
  waitMs?: number;
}

export const MODELS: ChainModel[] = [
  { id: 'gemini-4-hydrogen', thinking: { thinkingBudget: 0 }, tier: 'best' },
  { id: 'gemini-3.8-flash', thinking: { thinkingLevel: 'low' }, tier: 'best' },
  { id: 'gemini-3.7-flash', thinking: { thinkingLevel: 'low' }, tier: 'best' },
  // fast waits come from measured first-word times, with room for each model's normal range:
  // a model cut off as slow is also skipped for 2 min
  // 1.4-5.0 s, the best fast answers
  { id: 'gemini-3.1-flash-lite', thinking: { thinkingLevel: 'low' }, tier: 'fast', waitMs: 5_000 },
  // usually 1.3-1.8 s, slower means it has stalled
  { id: 'gemini-3-flash-preview', thinking: { thinkingLevel: 'minimal' }, tier: 'fast', waitMs: 2_500 },
  // 1.0-1.6 s, or 3.5 s and more when it's struggling
  { id: 'gemini-3.5-flash-lite', thinking: { thinkingLevel: 'minimal' }, tier: 'fast', waitMs: 2_500 },
  { id: 'gemini-2.5-flash', thinking: { thinkingBudget: 0 }, tier: 'fast' },
];

export interface ChainLimits {
  // total for the best models, from the start of the request to the first word
  bestPhaseMs: number;
  // don't start another best model with less than this left
  minBestTryMs: number;
  fastWaitMs: number;
  // the last model left to try gets at least this long: there's nothing to switch to
  lastResortWaitMs: number;
  // longest pause between two pieces of an answer
  idleMs: number;
}

export const LIMITS: ChainLimits = { bestPhaseMs: 6_000, minBestTryMs: 3_000, fastWaitMs: 5_000, lastResortWaitMs: 10_000, idleMs: 15_000 };

export type FailureKind = 'daily-quota' | 'rate-limit' | 'overloaded' | 'bad-request' | 'slow' | 'empty' | 'other';

// how long a failed model is skipped on later messages (daily quota: see dailyQuotaCooldownMs)
export const COOLDOWN_MS: Record<Exclude<FailureKind, 'daily-quota'>, number> = {
  'rate-limit': 60_000, // used when the error has no retryDelay
  overloaded: 2 * 60_000,
  slow: 2 * 60_000,
  'bad-request': 30 * 60_000,
  empty: 0, // a blocked question, not a broken model
  other: 2 * 60_000,
};

export type Cooldowns = Map<string, { until: number; kind: FailureKind }>;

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

// daily quotas reset at midnight Pacific (ai.google.dev/gemini-api/docs/rate-limits)
// in the first hour after a reset the error may only mean Google hasn't applied it yet: retry after 15 min
// off by up to an hour on the two daylight-saving change days
export function dailyQuotaCooldownMs(now: number): number {
  const sinceReset = msSincePacificMidnight(now);
  if (sinceReset < JUST_RESET_WINDOW_MS) return JUST_RESET_RETRY_MS;
  return DAY_MS - sinceReset + AFTER_RESET_MS;
}

export function allOutOfDailyQuota(cooldowns: Cooldowns, now: number, models: ChainModel[] = MODELS): boolean {
  return models.every((m) => {
    const c = cooldowns.get(m.id);
    return c?.kind === 'daily-quota' && c.until > now;
  });
}

export class SlowModelError extends Error {
  constructor(modelId: string, waitedMs: number) {
    super(`${modelId}: no text within ${waitedMs} ms`);
    this.name = 'SlowModelError';
  }
}

const EMPTY_RESPONSE = 'empty response';

export function classifyError(error: unknown): { kind: FailureKind; retryAfterMs?: number } {
  if (error instanceof SlowModelError) return { kind: 'slow' };
  const e = (error ?? {}) as { statusCode?: number; responseBody?: string; message?: string };
  if (e.message === EMPTY_RESPONSE) return { kind: 'empty' };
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

// yields text pieces, throws on any error
export type Attempt = (model: ChainModel, signal: AbortSignal) => AsyncIterable<string>;

// one model's part in a request, for the debug trace sent with each reply
export interface ChainStep {
  model: string;
  thinking?: string;
  result: 'answered' | 'broke-mid-answer' | FailureKind | 'skipped-cooling-down' | 'skipped-no-time-left';
  startMs?: number;
  waitMs?: number;
  // ms since the request started, like startMs
  firstWordMs?: number;
  tookMs?: number;
  status?: number;
  coolingDown?: { reason: FailureKind; minLeft: number };
}

type ChainOutcome =
  | { ok: true; modelId: string; firstWordMs: number }
  | { ok: false; error: unknown; midStream: boolean; sawQuota: boolean };

export type ChainResult = ChainOutcome & { steps: ChainStep[]; totalMs: number };

export const sec = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

// 45 -> "45 min", 60 -> "1h", 958 -> "15h 58m"
export const waitText = (min: number) =>
  min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ''}`;

export const thinkingLabel = (t: ThinkingConfig) => ('thinkingLevel' in t ? t.thinkingLevel : `budget ${t.thinkingBudget}`);

export function describeStep(step: ChainStep): string {
  const s = { ...step, model: step.thinking ? `${step.model} (${step.thinking})` : step.model };
  switch (s.result) {
    case 'answered':
      return `${s.model}: answered, first word ${sec((s.firstWordMs ?? 0) - (s.startMs ?? 0))}, done ${sec(s.tookMs ?? 0)}`;
    case 'skipped-cooling-down':
      return `${s.model}: skipped (${s.coolingDown?.reason}, ${waitText(s.coolingDown?.minLeft ?? 0)} left)`;
    case 'skipped-no-time-left':
      return `${s.model}: skipped (no time left)`;
    case 'slow':
      return `${s.model}: no text in ${sec(s.waitMs ?? 0)}`;
    default:
      return `${s.model}: ${s.status ? `${s.status} ` : ''}${s.result} after ${sec(s.tookMs ?? 0)}`;
  }
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error)).slice(0, 160);

export async function runChain(opts: {
  attempt: Attempt;
  emit: (text: string) => void;
  cooldowns: Cooldowns;
  models?: ChainModel[];
  limits?: ChainLimits;
  now?: () => number;
  log?: (line: string) => void;
  // aborted when the visitor leaves
  signal?: AbortSignal;
}): Promise<ChainResult> {
  const { attempt, emit, cooldowns, models = MODELS, limits = LIMITS, now = Date.now, log = () => {}, signal } = opts;
  const start = now();
  const steps: ChainStep[] = [];
  // steps in priority order, ending at the model that answered
  const order = (id: string) => models.findIndex((m) => m.id === id);
  const done = (r: ChainOutcome): ChainResult => ({
    ...r,
    steps: [...steps]
      .filter((st) => !r.ok || order(st.model) <= order(r.modelId))
      .sort((a, b) => order(a.model) - order(b.model)),
    totalMs: now() - start,
  });

  let queue = models.filter((m) => (cooldowns.get(m.id)?.until ?? 0) <= start);
  const skipped = models.filter((m) => !queue.includes(m));
  if (skipped.length > 0) {
    const why = skipped.map((m) => {
      const c = cooldowns.get(m.id)!;
      return `${m.id} (${c.kind}, ${Math.ceil((c.until - start) / 60_000)} min left)`;
    });
    log(`[chat] skipping: ${why.join(', ')}`);
  }
  if (queue.length === 0) {
    // everything is cooling down: retry the short-lived ones, never the ones out of daily quota
    queue = models.filter((m) => cooldowns.get(m.id)?.kind !== 'daily-quota');
  }
  for (const m of models) {
    if (queue.includes(m)) continue;
    const c = cooldowns.get(m.id)!;
    steps.push({ model: m.id, thinking: thinkingLabel(m.thinking), result: 'skipped-cooling-down', coolingDown: { reason: c.kind, minLeft: Math.ceil((c.until - start) / 60_000) } });
  }
  if (queue.length === 0) {
    log('[chat] every model is out of daily quota until the reset');
    return done({ ok: false, error: new Error('every model is out of daily quota'), midStream: false, sawQuota: true });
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
        log(`[chat] skip "${model.id}": ${elapsed} ms gone, too little time left for a slower model`);
        steps.push({ model: model.id, thinking: thinkingLabel(model.thinking), result: 'skipped-no-time-left', startMs: elapsed });
        continue;
      }
      waitMs = left;
    }
    if (isLast) waitMs = Math.max(waitMs, limits.lastResortWaitMs);

    const step: ChainStep = { model: model.id, thinking: thinkingLabel(model.thinking), result: 'other', startMs: elapsed, waitMs };
    steps.push(step);
    const abort = new AbortController();
    const stopAfter = (ms: number) => setTimeout(() => abort.abort(new SlowModelError(model.id, ms)), ms);
    let timer = stopAfter(waitMs);
    const onLeave = () => abort.abort(signal?.reason);
    signal?.addEventListener('abort', onLeave);
    const t0 = now();
    let started = false;
    try {
      for await (const text of attempt(model, abort.signal)) {
        if (!text) continue;
        clearTimeout(timer);
        timer = stopAfter(limits.idleMs);
        if (!started) {
          started = true;
          step.firstWordMs = now() - start;
          log(`[chat] "${model.id}" first text after ${now() - t0} ms (${now() - start} ms since request)`);
        }
        emit(text);
      }
      if (!started) throw abort.signal.aborted ? abort.signal.reason : new Error(EMPTY_RESPONSE);
      cooldowns.delete(model.id);
      Object.assign(step, { result: 'answered', tookMs: now() - t0 });
      return done({ ok: true, modelId: model.id, firstWordMs: step.firstWordMs! });
    } catch (err) {
      if (signal?.aborted) {
        log(`[chat] visitor left, "${model.id}" stopped after ${now() - t0} ms`);
        return done({ ok: false, error: signal.reason, midStream: started, sawQuota });
      }
      const error = abort.signal.aborted && !started ? abort.signal.reason : err;
      const status = (error as { statusCode?: number } | undefined)?.statusCode;
      if (started) {
        // text already went out, another model would mix two answers
        log(`[chat] "${model.id}" broke mid-answer: ${errorMessage(error)}`);
        Object.assign(step, { result: 'broke-mid-answer', tookMs: now() - t0, status });
        return done({ ok: false, error, midStream: true, sawQuota });
      }
      const { kind, retryAfterMs } = classifyError(error);
      if (kind === 'daily-quota' || kind === 'rate-limit') sawQuota = true;
      const skipMs = kind === 'daily-quota' ? dailyQuotaCooldownMs(now()) : (retryAfterMs ?? COOLDOWN_MS[kind]);
      cooldowns.set(model.id, { until: now() + skipMs, kind });
      lastError = error;
      Object.assign(step, { result: kind, tookMs: now() - t0, status });
      log(`[chat] "${model.id}" ${kind} after ${now() - t0} ms, skipped for ${Math.ceil(skipMs / 60_000)} min: ${errorMessage(error).slice(0, 100)}`);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onLeave);
    }
  }
  return done({ ok: false, error: lastError, midStream: false, sawQuota });
}
