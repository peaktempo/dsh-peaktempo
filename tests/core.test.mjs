import test from 'node:test';
import assert from 'node:assert/strict';
import policyModule from '../.build/core/policy.js';
import bundleModule from '../.build/core/bundled.js';
import engine from '../.build/core/engine.js';
import time from '../.build/core/time.js';
const { validatePolicy, lookupModel, reviewPolicy, applicablePolicy } = policyModule;
const { bundledPolicy } = bundleModule;
const { evaluate, nextTransition, intervals, dailyIntervals, weeklyIntervals } = engine;
const { DAY, civilDate, formatInstant, formatInterval, countdown } = time;
const at = text => Date.parse(text);
// Explicit synthetic historical fixture, not evidence of historical billing rates.
function fixture(change = () => {}) {
  const value = structuredClone(bundledPolicy);
  value.effectiveAt = '2026-01-01T00:00:00.000Z';
  value.verifiedAt = '2026-01-01T00:00:00.000Z';
  value.reviewAfterDays = 366;
  change(value);
  return validatePolicy(value);
}
const p = fixture();
const official = { kind: 'official-deepseek-api', modelId: 'deepseek-flash' };

test('bundled policy is immutable, current baseline values and authoritative coverage', () => {
  assert.ok(Object.isFrozen(bundledPolicy.models[0].offPeak));
  assert.throws(() => { bundledPolicy.models[0].offPeak.output = '0'; });
  assert.equal(bundledPolicy.calendar.holidayDates.length, 62);
  assert.deepEqual(bundledPolicy.calendar.coverage, { from: '2026-01-01', until: '2028-01-01' });
  const m = lookupModel(bundledPolicy, 'deepseek-flash');
  assert.deepEqual(m.peak, { cacheHit: '0.006', cacheMiss: '0.30', output: '1.20' });
  assert.deepEqual(lookupModel(p, 'deepseek-v4-pro').offPeak, { cacheHit: '0.022', cacheMiss: '0.66', output: '1.98' });
  for (const alias of m.aliases) assert.equal(lookupModel(bundledPolicy, alias), m);
  assert.throws(() => lookupModel(p, 'third-party-flash'), /Unknown model/);
});

test('policy rejects off-peak rates above peak and accepts equal rates', () => {
  for (const key of ['cacheHit', 'cacheMiss', 'output']) {
    const value = structuredClone(bundledPolicy);
    value.models[0].offPeak[key] = '9.99';
    assert.throws(() => validatePolicy(value), /off-peak rate exceeds peak rate/);
  }
  const equal = structuredClone(bundledPolicy);
  equal.models[0].offPeak.cacheHit = equal.models[0].peak.cacheHit;
  assert.doesNotThrow(() => validatePolicy(equal));
});

for (const [instant, before, after] of [
  ['2026-11-23T01:00:00Z','off-peak','peak'], ['2026-11-23T04:00:00Z','peak','off-peak'],
  ['2026-11-23T06:00:00Z','off-peak','peak'], ['2026-11-23T10:00:00Z','peak','off-peak'],
]) test(`half-open boundary ${instant}, including 1ms before`, () => {
  const t = at(instant);
  assert.equal(evaluate(p, t-1).period, before);
  assert.equal(evaluate(p, t).period, after);
  assert.equal(evaluate(p, t+1).period, after);
  assert.equal(nextTransition(p, t-1).at, t);
  assert.ok(nextTransition(p, t).at > t);
});

test('normal week has 133 off-peak hours and one merged 63h weekend', () => {
  const spans = weeklyIntervals(p, '2026-11-23');
  assert.equal(spans.filter(s => s.evaluation.period === 'off-peak').reduce((n,s) => n+s.end-s.start, 0)/3600000, 133);
  const weekend = spans.find(s => s.start === at('2026-11-27T10:00:00Z'));
  assert.equal(weekend.end, at('2026-11-30T00:00:00Z')); // weekly range clips final hour
  const extended = intervals(p, at('2026-11-27T10:00:00Z'), at('2026-11-30T02:00:00Z'));
  assert.equal((extended[0].end-extended[0].start)/3600000, 63);
  assert.equal(nextTransition(p, at('2026-11-27T10:00:00Z')).at, at('2026-11-30T01:00:00Z'));
  assert.equal(spans[0].start, at('2026-11-23T00:00:00Z'));
  for (let i=1; i<spans.length; i++) assert.equal(spans[i-1].end, spans[i].start);
});

test('official holidays override weekday peaks provisionally; make-up weekends remain off', () => {
  for (const d of ['2026-01-01','2026-02-16','2026-04-06','2026-05-04','2026-06-19','2026-09-25','2026-10-01']) {
    const e = evaluate(p, at(d+'T02:00:00Z'), official);
    assert.equal(e.period, 'off-peak'); assert.equal(e.confidence, 'provisional');
    assert.ok(e.reasons.includes('holiday-interpretation-unconfirmed')); assert.equal(e.rates, null);
  }
  for (const d of p.calendar.makeUpWorkDates) assert.equal(evaluate(p, at(d+'T02:00:00Z')).period, 'off-peak');
  const confirmed = fixture(v => { v.calendar.interpretation = 'confirmed'; });
  assert.equal(evaluate(confirmed, at('2026-10-01T02:00:00Z')).confidence, 'verified');
});

test('missing and year-end coverage remain explicit; civil dates do not use host timezone', () => {
  const missing = fixture(v => { v.calendar.coverage=null; v.calendar.holidayDates=[]; v.calendar.makeUpWorkDates=[]; });
  assert.equal(evaluate(missing, at('2026-11-23T02:00:00Z')).period, 'unknown');
  assert.equal(evaluate(missing, at('2026-11-28T02:00:00Z')).period, 'off-peak');
  assert.equal(evaluate(missing, at('2026-11-28T02:00:00Z')).confidence, 'unknown');
  const edge = at('2027-12-31T16:00:00Z');
  assert.equal(civilDate(edge, 'Asia/Shanghai'), '2028-01-01');
  assert.equal(evaluate(p, edge-1).calendar, 'covered');
  assert.equal(evaluate(p, edge).calendar, 'missing');
  assert.equal(evaluate(p, at('2028-01-03T02:00:00Z')).period, 'unknown');
  const spans = intervals(p, edge-1, edge+1);
  assert.equal(spans.length, 2); assert.equal(spans[1].start, edge);
});

test('2027 holiday coverage preserves provisional interpretation and pricing freshness', () => {
  const fresh = fixture(v => {
    v.effectiveAt = '2027-01-01T00:00:00.000Z';
    v.verifiedAt = '2027-01-01T00:00:00.000Z';
  });
  assert.equal(bundledPolicy.calendar.makeUpWorkDates.length, 11);
  for (const d of ['2027-01-01','2027-02-05','2027-04-05','2027-05-03','2027-06-09','2027-09-15','2027-10-01']) {
    const e = evaluate(fresh, at(d+'T02:00:00Z'), official);
    assert.equal(e.calendar, 'covered');
    assert.equal(e.period, 'off-peak');
    assert.equal(e.confidence, 'provisional');
    assert.ok(e.reasons.includes('holiday-interpretation-unconfirmed'));
    assert.equal(e.rates, null);
  }
  for (const d of ['2027-01-31','2027-02-14','2027-05-08','2027-09-26','2027-10-09']) {
    assert.ok(fresh.calendar.makeUpWorkDates.includes(d));
    assert.equal(evaluate(fresh, at(d+'T02:00:00Z')).period, 'off-peak');
  }
  assert.equal(evaluate(fresh, at('2027-01-04T02:00:00Z')).period, 'peak');
  const stale = evaluate(bundledPolicy, at('2027-01-04T02:00:00Z'), official);
  assert.equal(stale.calendar, 'covered');
  assert.equal(stale.freshness, 'stale');
  assert.equal(stale.rates, null);
});

test('freshness, effective dates, provider and model are independent', () => {
  const now = at('2026-11-26T02:00:00Z');
  assert.equal(evaluate(bundledPolicy, now-3*DAY).period, 'unknown');
  assert.equal(evaluate(bundledPolicy, now, { kind: 'unknown', modelId: 'deepseek-flash' }).applicability, 'reference-only');
  assert.equal(evaluate(bundledPolicy, now, { kind: 'other', modelId: 'deepseek-flash' }).rates, null);
  assert.equal(evaluate(bundledPolicy, now, { kind: 'official-deepseek-api', modelId: 'mystery' }).applicability, 'unknown-model');
  assert.equal(evaluate(bundledPolicy, now, { kind: 'official-deepseek-api' }).applicability, 'unknown-model');
  assert.deepEqual(evaluate(bundledPolicy, now, official).rates, bundledPolicy.models[0].peak);
  const expiry = at(bundledPolicy.verifiedAt)+30*DAY;
  assert.equal(evaluate(bundledPolicy, expiry-1).freshness, 'current');
  assert.equal(evaluate(bundledPolicy, expiry).freshness, 'stale');
  assert.equal(evaluate(bundledPolicy, expiry, official).rates, null);
});

test('manual policy review keeps known-good history and does not activate future versions early', () => {
  const history = Object.freeze([bundledPolicy]);
  const bad = reviewPolicy(history, { schemaVersion: 3 });
  assert.equal(bad.history, history); assert.ok(bad.error);
  const candidate = structuredClone(bundledPolicy);
  candidate.policyVersion='future-test'; candidate.effectiveAt='2027-01-01T00:00:00.000Z';
  const good = reviewPolicy(history, candidate);
  assert.equal(good.error, null);
  assert.equal(applicablePolicy(good.history, at('2026-12-31T23:59:59.999Z')), bundledPolicy);
  assert.equal(applicablePolicy(good.history, at(candidate.effectiveAt)).policyVersion, 'future-test');
  assert.equal(applicablePolicy(history, at('2025-01-01')), null);
  assert.ok(reviewPolicy(history, bundledPolicy).error);
});

test('DST gaps and folds, UTC/China and cross-year displays use Intl', () => {
  assert.match(formatInstant(at('2026-03-08T06:59:59Z'), 'America/New_York'), /01:59:59/);
  assert.match(formatInstant(at('2026-03-08T07:00:00Z'), 'America/New_York'), /03:00:00/);
  const fold1=formatInstant(at('2026-11-01T05:30:00Z'), 'America/New_York');
  const fold2=formatInstant(at('2026-11-01T06:30:00Z'), 'America/New_York');
  assert.match(fold1, /01:30:00/); assert.match(fold2, /01:30:00/); assert.notEqual(fold1, fold2);
  const range=formatInterval(at('2026-12-31T15:59:00Z'),at('2026-12-31T16:01:00Z'),'Asia/Shanghai');
  assert.match(range,/2026/); assert.match(range,/2027/);
  assert.match(formatInstant(at('2026-11-23T01:00:00Z'),'Asia/Shanghai'),/09:00:00/);
  assert.match(formatInstant(at('2026-11-23T13:00:00Z'),'UTC','en',true),/PM/);
  assert.throws(() => formatInstant(0,'Invalid/Zone'), RangeError);
});

test('bounded no-next-transition, invalid timestamps/ranges, absolute countdown', () => {
  const flat = fixture(v => { v.schedule.peakMinutes=[]; });
  assert.equal(nextTransition(flat, at('2026-11-23T02:00:00Z')), null);
  assert.equal(nextTransition(p, at('2026-11-27T11:00:00Z'),1), null);
  assert.equal(countdown(3000,1000),2000); assert.equal(countdown(3000,4000),0); assert.equal(countdown(null,0),null);
  for (const bad of [NaN,Infinity,1.1]) assert.throws(() => evaluate(p,bad));
  assert.throws(() => dailyIntervals(p,'2026-02-30'));
  assert.throws(() => intervals(p,0,0)); assert.throws(() => intervals(p,0,367*DAY));
  assert.throws(() => nextTransition(p,0,0));
});

for (const [name, change] of [
  ['overlap',v=>v.schedule.peakMinutes=[[60,240],[239,600]]],
  ['backward',v=>v.schedule.peakMinutes=[[60,20]]], ['range',v=>v.schedule.peakMinutes=[[0,1441]]],
  ['fraction',v=>v.schedule.peakMinutes=[[0.1,60]]], ['weekday',v=>v.schedule.weekdays=[7]],
  ['duplicate weekday',v=>v.schedule.weekdays=[1,1]], ['zone',v=>v.schedule.timezone='Europe/Belgrade'],
  ['negative price',v=>v.models[0].peak.output='-1'], ['infinite price',v=>v.models[0].peak.output=Infinity],
  ['numeric price',v=>v.models[0].peak.output=1.2], ['duplicate alias',v=>v.models[1].aliases=['deepseek-flash']],
  ['unreal date',v=>v.calendar.holidayDates=['2026-02-30']], ['coverage',v=>v.calendar.coverage.until='2025-01-01'],
  ['outside coverage',v=>v.calendar.holidayDates=['2028-01-01']], ['HTTP source',v=>v.sources=['http://example.com']],
  ['schema',v=>v.schemaVersion=2], ['unknown field',v=>v.execute='alert(1)'],
  ['invalid instant',v=>v.verifiedAt='2026-02-30T00:00:00.000Z'],
  ['conflicting exception',v=>v.calendar.makeUpWorkDates=['2026-01-01']],
]) test(`reject malformed policy: ${name}`, () => {
  const value=structuredClone(bundledPolicy); change(value); assert.throws(()=>validatePolicy(value));
});
