export type Period = 'peak' | 'off-peak' | 'unknown';
export type Rates = Readonly<{ cacheHit: string; cacheMiss: string; output: string }>;
export interface Policy {
  readonly schemaVersion: 1;
  readonly policyVersion: string;
  readonly effectiveAt: string;
  readonly verifiedAt: string;
  readonly reviewAfterDays: number;
  readonly sources: readonly string[];
  readonly currency: 'USD';
  readonly schedule: Readonly<{
    timezone: 'UTC'; weekdays: readonly number[];
    peakMinutes: readonly (readonly [number, number])[];
  }>;
  readonly calendar: Readonly<{
    version: string; jurisdiction: 'CN'; timezone: 'Asia/Shanghai';
    interpretation: 'provisional' | 'confirmed';
    coverage: Readonly<{ from: string; until: string }> | null;
    holidayDates: readonly string[]; makeUpWorkDates: readonly string[];
    sources: readonly string[];
  }>;
  readonly models: readonly Readonly<{
    id: string; aliases: readonly string[]; peak: Rates; offPeak: Rates;
  }>[];
}

function assert(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(`Invalid policy: ${message}`);
}
function record(value: unknown): Record<string, unknown> {
  assert(value !== null && typeof value === 'object' && !Array.isArray(value), 'object required');
  return value as Record<string, unknown>;
}
function keys(value: Record<string, unknown>, expected: string[]): void {
  assert(Object.keys(value).length === expected.length && expected.every(k => Object.hasOwn(value, k)), 'unexpected or missing fields');
}
export function isCivilDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value + 'T00:00:00Z'))
    && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
}
function instant(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}
function strings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(v => typeof v === 'string' && v.length > 0 && v.length <= 250);
}
function sources(value: unknown): void {
  assert(strings(value) && value.length > 0, 'sources');
  for (const source of value) {
    const url = new URL(source);
    assert(url.protocol === 'https:' && !url.username && !url.password, 'HTTPS source required');
  }
}
function dates(value: unknown): asserts value is string[] {
  assert(Array.isArray(value) && value.every(isCivilDate) && new Set(value).size === value.length, 'unique real civil dates required');
}
function rates(value: unknown): asserts value is Rates {
  const r = record(value);
  keys(r, ['cacheHit', 'cacheMiss', 'output']);
  for (const rate of Object.values(r)) assert(typeof rate === 'string' && /^(0|[1-9]\d{0,5})(\.\d{1,6})?$/.test(rate), 'nonnegative decimal token rate');
}
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

/** Validates untrusted JSON data. Only this schema's UTC schedule is supported. */
export function validatePolicy(input: unknown): Policy {
  const p = record(input);
  keys(p, ['schemaVersion', 'policyVersion', 'effectiveAt', 'verifiedAt', 'reviewAfterDays', 'sources', 'currency', 'schedule', 'calendar', 'models']);
  assert(p.schemaVersion === 1 && typeof p.policyVersion === 'string' && /^[\w.-]{1,100}$/.test(p.policyVersion), 'version');
  assert(instant(p.effectiveAt) && instant(p.verifiedAt), 'ISO UTC instants');
  assert(Number.isInteger(p.reviewAfterDays) && Number(p.reviewAfterDays) >= 1 && Number(p.reviewAfterDays) <= 366, 'review interval');
  assert(p.currency === 'USD', 'currency'); sources(p.sources);
  const s = record(p.schedule); keys(s, ['timezone', 'weekdays', 'peakMinutes']);
  assert(s.timezone === 'UTC', 'unsupported schedule timezone');
  assert(Array.isArray(s.weekdays) && s.weekdays.every(v => Number.isInteger(v) && v >= 0 && v <= 6)
    && new Set(s.weekdays).size === s.weekdays.length, 'weekdays');
  assert(Array.isArray(s.peakMinutes), 'peak intervals');
  let end = -1;
  for (const pair of s.peakMinutes) {
    assert(Array.isArray(pair) && pair.length === 2, 'interval pair');
    const [a, b] = pair;
    assert(Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b <= 1440 && a < b && a >= end, 'sorted disjoint minute intervals');
    end = b;
  }
  const c = record(p.calendar);
  keys(c, ['version', 'jurisdiction', 'timezone', 'interpretation', 'coverage', 'holidayDates', 'makeUpWorkDates', 'sources']);
  assert(typeof c.version === 'string' && c.version.length > 0 && c.jurisdiction === 'CN' && c.timezone === 'Asia/Shanghai', 'calendar identity');
  assert(c.interpretation === 'provisional' || c.interpretation === 'confirmed', 'calendar interpretation');
  sources(c.sources); dates(c.holidayDates); dates(c.makeUpWorkDates);
  const makeUpWorkDates = c.makeUpWorkDates;
  assert(!c.holidayDates.some(d => makeUpWorkDates.includes(d)), 'holiday/workday conflict');
  if (c.coverage !== null) {
    const coverage = record(c.coverage); keys(coverage, ['from', 'until']);
    assert(isCivilDate(coverage.from) && isCivilDate(coverage.until) && coverage.from < coverage.until, 'calendar coverage');
    for (const d of [...c.holidayDates, ...c.makeUpWorkDates]) assert(d >= coverage.from && d < coverage.until, 'date outside coverage');
  } else assert(c.holidayDates.length === 0 && c.makeUpWorkDates.length === 0, 'dates require coverage');
  assert(Array.isArray(p.models) && p.models.length > 0, 'models');
  const ids = new Set<string>();
  for (const value of p.models) {
    const m = record(value); keys(m, ['id', 'aliases', 'peak', 'offPeak']);
    assert(typeof m.id === 'string' && strings(m.aliases), 'model identity');
    for (const id of [m.id, ...m.aliases]) {
      assert(/^[a-z0-9][a-z0-9-]{0,99}$/.test(id) && !ids.has(id), 'duplicate/invalid model id or alias'); ids.add(id);
    }
    rates(m.peak); rates(m.offPeak);
    for (const key of ['cacheHit', 'cacheMiss', 'output'] as const) {
      assert(Number(m.offPeak[key]) <= Number(m.peak[key]), 'off-peak rate exceeds peak rate');
    }
  }
  return freeze(structuredClone(input)) as Policy;
}

export function lookupModel(policy: Policy, id: string) {
  const model = policy.models.find(m => m.id === id || m.aliases.includes(id));
  if (!model) throw new Error(`Unknown model: ${id}`);
  return model;
}

/** Pure manual-update state: invalid candidates preserve the immutable known-good set. */
export function reviewPolicy(history: readonly Policy[], candidate: unknown): Readonly<{ history: readonly Policy[]; error: string | null }> {
  try {
    const next = validatePolicy(candidate);
    if (history.some(p => p.policyVersion === next.policyVersion || p.effectiveAt === next.effectiveAt)) throw new Error('Duplicate policy version/effective instant');
    return Object.freeze({ history: Object.freeze([...history, next].sort((a, b) => a.effectiveAt.localeCompare(b.effectiveAt))), error: null });
  } catch (error) { return Object.freeze({ history, error: error instanceof Error ? error.message : 'Invalid policy' }); }
}
export function applicablePolicy(history: readonly Policy[], at: number): Policy | null {
  if (!Number.isFinite(at)) throw new RangeError('Invalid timestamp');
  return history.filter(p => Date.parse(p.effectiveAt) <= at).sort((a, b) => b.effectiveAt.localeCompare(a.effectiveAt))[0] ?? null;
}
