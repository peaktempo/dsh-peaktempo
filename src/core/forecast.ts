import { intervals, evaluate } from './engine.js';
import type { Policy } from './policy.js';
import { civilDate, DAY } from './time.js';

export function validZone(zone: string): boolean {
  if (!zone || zone.length > 100 || /^[+-]/.test(zone)) return false;
  try { new Intl.DateTimeFormat('en', { timeZone: zone }); return true; } catch { return false; }
}
/** Find the first instant of a civil day, including short/long DST days. */
export function civilStart(date: string, zone: string): number {
  const target = Date.parse(date + 'T00:00:00Z');
  if (!Number.isFinite(target) || new Date(target).toISOString().slice(0,10) !== date || !validZone(zone)) throw new RangeError('Invalid civil day/zone');
  let lo = target - 2 * DAY, hi = target + 2 * DAY;
  while (lo < hi) {
    const mid = lo + Math.floor((hi-lo)/2);
    if (civilDate(mid, zone) < date) lo = mid + 1; else hi = mid;
  }
  return lo;
}
export function forecast(policy: Policy, date: string, zone: string, days = 7, policyUntil = Infinity) {
  if (!Number.isInteger(days) || days < 1 || days > 7) throw new RangeError('Forecast days');
  const first = civilStart(date, zone);
  const utc = Date.parse(date+'T00:00:00Z');
  const starts = [first, ...Array.from({length:days}, (_,i)=>civilStart(new Date(utc+(i+1)*DAY).toISOString().slice(0,10),zone))];
  const from=starts[0]!, end=starts.at(-1)!;
  const all = from<Math.min(end,policyUntil)?intervals(policy,from,Math.min(end,policyUntil)):[];
  if(policyUntil<end)all.push({start:Math.max(from,policyUntil),end,evaluation:{...evaluate(policy,Math.max(from,policyUntil)),period:'unknown',confidence:'unknown',rates:null,reasons:['policy-staged']}});
  return starts.slice(0,-1).map((start,i)=> {
    const end = starts[i+1]!;
    const spans = all.filter(s=>s.start<end && s.end>start).map(s=>({...s,start:Math.max(s.start,start),end:Math.min(s.end,end)}));
    return { date:new Date(utc+i*DAY).toISOString().slice(0,10), start, end, spans,
      verifiedOffPeakMs:spans.filter(s=>s.evaluation.period==='off-peak' && s.evaluation.confidence==='verified').reduce((sum,s)=>sum+s.end-s.start,0) };
  });
}
