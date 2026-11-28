import * as React from 'react';
import { plan, planCosts, planningDates, validPlanMinutes, MINUTE, type PlanRequest } from './core/planner.js';
import type { Policy } from './core/policy.js';
import type { Workload } from './core/cost.js';
import { formatInstant } from './core/time.js';
import { nextTransition, evaluate } from './core/engine.js';
import { displayZone, type Preferences } from './preferences.js';
import type { Translate } from './host-contract.js';
const h=React.createElement;
export interface PlannerProps {policy:Policy;policyUntil:number;now:number;prefs:Preferences;t:Translate;locale:string;model:string;workload:Workload|null}
function utcInput(value:string):number|null {
 if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))return null;
 const n=Date.parse(value+'Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,16)===value?n:null;
}
export function Planner({policy,policyUntil,now,prefs,t,locale,model,workload}:PlannerProps) {
 const [duration,setDuration]=React.useState(String(prefs.durationMinutes)),[margin,setMargin]=React.useState(String(prefs.marginMinutes));
 const [earliest,setEarliest]=React.useState(''),[deadline,setDeadline]=React.useState('');
 const from=earliest?utcInput(earliest):now,until=deadline?utcInput(deadline):null;
 const valid=!!duration&&!!margin&&validPlanMinutes(Number(duration),1)&&validPlanMinutes(Number(margin))&&from!==null&&(!deadline||until!==null);
 const request:PlanRequest|null=valid?{now,earliest:from!,deadline:until,durationMinutes:Number(duration),marginMinutes:Number(margin)}:null;
 // Recompute from the shared wall clock, bounded by seven days; this retains
 // exact-fit and wait calculations even inside a minute.
 const result=React.useMemo(()=>request?(workload?planCosts(policy,model,workload,request,policyUntil):{...plan(policy,request,policyUntil),runNow:null,wait:null,savings:null}):null,[policy,policyUntil,model,workload?.input,workload?.output,workload?.cacheBp,now,earliest,deadline,duration,margin]);
 const zone=displayZone(prefs), fmt=(n:number)=>formatInstant(n,zone,locale,prefs.hour12);
 const mins=(n:number)=>{const m=Math.ceil(n/MINUTE);return `${Math.floor(m/60)} ${t('hours')} ${m%60} ${t('minutes')}`;};
 const money=(n:string)=>new Intl.NumberFormat(locale,{style:'currency',currency:'USD',maximumFractionDigits:16}).format(Number(n));
 const field=(label:string,value:string,set:(s:string)=>void,extra:Record<string,unknown>)=>h('label',{className:'peaktempo-field'},t(label),h('input',{value,'aria-label':t(label),onChange:(e:React.ChangeEvent<HTMLInputElement>)=>set(e.target.value),...extra}));
 const next=React.useMemo(()=>nextTransition(policy,now),[policy,Math.floor(now/MINUTE)]);
 const evaluation=evaluate(policy,now),{holiday,weekend}=planningDates(policy,now);
 return h('section',{className:'peaktempo-section'},h('h3',null,t('planner')),h('p',{className:'peaktempo-muted'},t('plannerIntro')),
 h('div',{className:'peaktempo-grid'},field('duration',duration,setDuration,{type:'number',min:1,max:10080}),field('margin',margin,setMargin,{type:'number',min:0,max:10080}),field('earliest',earliest,setEarliest,{type:'datetime-local'}),field('deadline',deadline,setDeadline,{type:'datetime-local'})),
 !valid?h('p',{role:'status'},t('invalidPlan')):result?h(React.Fragment,null,
 result.slot?h('div',{className:'peaktempo-cost'},h('strong',null,t('recommended')),h('span',null,t('start'),': ',fmt(result.slot.start)),h('span',null,t('finish'),': ',fmt(result.slot.end)),h('span',null,t('reservedUntil'),': ',fmt(result.slot.reservedUntil)),h('span',null,t('waitTime'),': ',mins(result.slot.waitMs),' · ',t('duration'),': ',mins(Number(duration)*MINUTE))):h('div',{className:'peaktempo-cost'},h('strong',null,t('noFit')),result.longest?h('span',null,t('longest'),': ',fmt(result.longest.start),' – ',fmt(result.longest.end),' · ',mins(result.longest.end-result.longest.start)):h('span',null,t('noAlternative')),h('small',null,t('adjustPlan'))),
 h('div',{className:'peaktempo-grid'},...([['runNow',result.runNow],['wait',result.wait],['savings',result.savings]] as const).map(([k,v])=>h('div',{key:k,className:'peaktempo-cost'},h('small',null,t(k)),h('strong',null,v===null?t('unavailable'):money(v))))),h('p',{className:'peaktempo-muted'},t('planCostLimit'))):null,
 h('p',null,t('providerAdvice')),evaluation.confidence!=='verified'?h('p',null,t('noComparison')):null,
 next&&next.at<policyUntil&&next.at-now<=60*MINUTE&&next.confidence==='verified'?h('p',null,t('approaching'),': ',fmt(next.at),' · ',t(next.to==='off-peak'?'offPeak':next.to)):null,
 weekend?h('p',null,t('weekendAdvice')):null,holiday?h('p',null,t('holidayAdvice')):null);
}
