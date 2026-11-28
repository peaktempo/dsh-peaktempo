import { lookupModel, type Policy, type Period, type Rates } from './policy.js';
import { civilDate, DAY, timestamp } from './time.js';

export type Applicability = 'official-api' | 'reference-only' | 'unsupported' | 'unknown-model';
export interface ProviderEvidence {
  // Integration must supply verified metadata, never a guess from a model name.
  readonly kind: 'official-deepseek-api' | 'other' | 'unknown';
  readonly modelId?: string;
}
export interface Evaluation {
  readonly period: Period;
  readonly confidence: 'verified' | 'provisional' | 'unknown';
  readonly reasons: readonly string[];
  readonly applicability: Applicability;
  readonly calendar: 'covered' | 'missing';
  readonly freshness: 'current' | 'stale' | 'not-yet-verified';
  readonly modelId: string | null;
  readonly rates: Rates | null;
}
const reference: ProviderEvidence = { kind: 'unknown' };

export function evaluate(policy: Policy, at: number, provider: ProviderEvidence = reference): Evaluation {
  timestamp(at);
  const date = new Date(at);
  const calendarDate = civilDate(at, policy.calendar.timezone);
  const covered = policy.calendar.coverage !== null && calendarDate >= policy.calendar.coverage.from && calendarDate < policy.calendar.coverage.until;
  const freshness = at < Date.parse(policy.verifiedAt) ? 'not-yet-verified'
    : at >= Date.parse(policy.verifiedAt) + policy.reviewAfterDays * DAY ? 'stale' : 'current';
  const minute = date.getUTCHours() * 60 + date.getUTCMinutes() + (date.getUTCSeconds() * 1000 + date.getUTCMilliseconds()) / 60000;
  const candidatePeak = policy.schedule.weekdays.includes(date.getUTCDay()) && policy.schedule.peakMinutes.some(([a,b]) => minute >= a && minute < b);
  const holiday = covered && policy.calendar.holidayDates.includes(calendarDate);
  const active = at >= Date.parse(policy.effectiveAt);
  const period: Period = !active ? 'unknown' : !candidatePeak || holiday ? 'off-peak' : covered ? 'peak' : 'unknown';
  const reasons: string[] = [];
  if (!active) reasons.push('policy-not-effective');
  if (!covered) reasons.push('calendar-out-of-coverage');
  if (freshness !== 'current') reasons.push(`policy-${freshness}`);
  if (candidatePeak && holiday && policy.calendar.interpretation === 'provisional') reasons.push('holiday-interpretation-unconfirmed');
  let applicability: Applicability = provider.kind === 'other' ? 'unsupported' : provider.kind === 'official-deepseek-api' ? 'official-api' : 'reference-only';
  let model: ReturnType<typeof lookupModel> | null = null;
  if (provider.modelId !== undefined) {
    try { model = lookupModel(policy, provider.modelId); }
    catch { if(provider.kind==='official-deepseek-api')applicability = 'unknown-model'; }
  } else if (provider.kind === 'official-deepseek-api') applicability = 'unknown-model';
  const confidence = period === 'unknown' || !covered ? 'unknown' : reasons.length ? 'provisional' : 'verified';
  return {
    period, confidence, reasons, applicability, calendar: covered ? 'covered' : 'missing', freshness,
    modelId: model?.id ?? null,
    rates: confidence === 'verified' && applicability === 'official-api' && model !== null && period !== 'unknown'
      ? period === 'peak' ? model.peak : model.offPeak : null,
  };
}

export interface Interval { readonly start: number; readonly end: number; readonly evaluation: Evaluation }
function signature(e: Evaluation): string {
  return JSON.stringify([e.period, e.confidence, e.reasons, e.calendar, e.freshness, e.applicability, e.modelId]);
}
/** Returns all evaluation boundaries, including midnight/coverage/freshness changes. */
function boundaries(policy: Policy, start: number, end: number): number[] {
  const values = new Set([start, end]);
  const add = (n: number) => { if (n > start && n < end) values.add(n); };
  for (let day = Math.floor(start / DAY) * DAY; day <= end; day += DAY) {
    add(day);
    for (const [a,b] of policy.schedule.peakMinutes) { add(day + a * 60000); add(day + b * 60000); }
    // China civil midnight from Intl-derived date; no fixed local offset.
    let lo = day, hi = Math.min(day + DAY, 8_640_000_000_000_000);
    const first = civilDate(lo, policy.calendar.timezone);
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (civilDate(mid, policy.calendar.timezone) === first) lo = mid + 1; else hi = mid;
    }
    add(lo);
  }
  add(Date.parse(policy.effectiveAt)); add(Date.parse(policy.verifiedAt));
  add(Date.parse(policy.verifiedAt) + policy.reviewAfterDays * DAY);
  return [...values].sort((a,b) => a-b);
}
export function intervals(policy: Policy, start: number, end: number, provider: ProviderEvidence = reference): Interval[] {
  timestamp(start); timestamp(end);
  if (end <= start || end - start > 366 * DAY) throw new RangeError('Interval range must be positive and <=366 days');
  const points = boundaries(policy, start, end);
  const result: Interval[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i]!, until = points[i + 1]!;
    const value = evaluate(policy, from, provider), prior = result.at(-1);
    if (prior && signature(prior.evaluation) === signature(value)) result[result.length - 1] = { ...prior, end: until };
    else result.push({ start: from, end: until, evaluation: value });
  }
  return result;
}
export function dailyIntervals(policy: Policy, utcDate: string): Interval[] {
  // Explicit UTC days. Display conversions never change schedule membership.
  const start = Date.parse(utcDate + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(utcDate) || !Number.isFinite(start) || new Date(start).toISOString().slice(0, 10) !== utcDate) throw new RangeError('Invalid UTC date');
  return intervals(policy, start, start + DAY);
}
export function weeklyIntervals(policy: Policy, utcStartDate: string): Interval[] {
  const start = dailyIntervals(policy, utcStartDate)[0]!.start;
  return intervals(policy, start, start + 7 * DAY);
}
export interface Transition { readonly at: number; readonly from: Period; readonly to: Period; readonly confidence: Evaluation['confidence'] }
/** Null means no period transition within this explicit bounded horizon, not forever. */
export function nextTransition(policy: Policy, now: number, horizonDays = 14): Transition | null {
  timestamp(now);
  if (!Number.isInteger(horizonDays) || horizonDays < 1 || horizonDays > 366) throw new RangeError('Invalid transition horizon');
  const all = intervals(policy, now, now + horizonDays * DAY);
  let from = all[0]!.evaluation.period;
  for (const span of all.slice(1)) {
    if (span.evaluation.period !== from) return { at: span.start, from, to: span.evaluation.period, confidence: span.evaluation.confidence };
    from = span.evaluation.period;
  }
  return null;
}
