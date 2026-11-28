import { intervals, type Interval } from './engine.js';
import { estimate, type Workload } from './cost.js';
import type { Policy } from './policy.js';
import { civilDate, DAY, timestamp } from './time.js';
// The pricing schedule uses UTC weekdays; only holiday dates use the China calendar.
export function planningDates(policy:Policy,now:number) {
  return {weekend:[0,6].includes(new Date(now).getUTCDay()),holiday:policy.calendar.holidayDates.includes(civilDate(now,policy.calendar.timezone))};
}
export const MINUTE=60000;
export const MAX_PLAN_MINUTES=7*24*60;
export interface PlanRequest { now:number; earliest:number; deadline:number|null; durationMinutes:number; marginMinutes:number }
export interface Window { start:number; end:number }
export function validPlanMinutes(n:number,minimum=0):boolean { return Number.isInteger(n)&&n>=minimum&&n<=MAX_PLAN_MINUTES; }
export function plan(policy:Policy,r:PlanRequest,policyUntil=Infinity) {
  if (![r.now,r.earliest,...(r.deadline===null?[]:[r.deadline])].every(Number.isSafeInteger)||!validPlanMinutes(r.durationMinutes,1)||!validPlanMinutes(r.marginMinutes)) throw new RangeError('Invalid plan');
  timestamp(r.now);timestamp(r.earliest);if(r.deadline!==null)timestamp(r.deadline);
  const start=Math.max(r.now,r.earliest), horizon=Math.min(r.now+7*DAY,policyUntil,r.deadline??Infinity);
  const length=(r.durationMinutes+r.marginMinutes)*MINUTE;
  const windows:Window[]=[];
  for(const s of start<horizon?intervals(policy,start,horizon):[]) {
    if(s.evaluation.confidence!=='verified'||s.evaluation.period!=='off-peak')continue;
    const last=windows.at(-1);
    if(last?.end===s.start)last.end=s.end;else windows.push({start:s.start,end:s.end});
  }
  const fit=windows.find(w=>w.end-w.start>=length);
  const longest=windows.reduce<Window|null>((best,w)=>!best||w.end-w.start>best.end-best.start?w:best,null);
  return {horizon,slot:fit?{start:fit.start,end:fit.start+r.durationMinutes*MINUTE,reservedUntil:fit.start+length,waitMs:fit.start-r.now}:null,longest};
}
// Never assume how tokens are distributed across a transition. Only a single
// verified rate period for the entire task permits a run-now estimate.
export function singlePeriod(spans:readonly Interval[]):'peak'|'off-peak'|null {
  const first=spans[0]?.evaluation.period;
  return (first==='peak'||first==='off-peak')&&spans.every(s=>s.evaluation.confidence==='verified'&&s.evaluation.period===first)?first:null;
}
export function planCosts(policy:Policy,model:string,w:Workload,r:PlanRequest,policyUntil=Infinity) {
  const result=plan(policy,r,policyUntil), cost=estimate(policy,model,w), end=r.now+r.durationMinutes*MINUTE;
  const period=end<=policyUntil?singlePeriod(intervals(policy,r.now,end)):null;
  const nowAllowed=r.earliest<=r.now&&(r.deadline===null||end+r.marginMinutes*MINUTE<=r.deadline);
  return {...result,runNow:period&&nowAllowed?(period==='peak'?cost.peak:cost.offPeak):null,wait:result.slot?cost.offPeak:null,savings:period&&nowAllowed&&result.slot?(period==='peak'?cost.difference:'0'):null};
}
