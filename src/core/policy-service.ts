import { bundledPolicy } from './bundled.js';
import { applicablePolicy, reviewPolicy, type Policy } from './policy.js';
export const policyKey='peaktempo.policies.v1';
export const MAX_POLICY_TEXT=256_000;
export const MAX_POLICIES=32;
export type PolicyHistory=readonly Policy[];
const baseline:PolicyHistory=Object.freeze([bundledPolicy]);
export function importPolicy(history:PolicyHistory,text:string,now:number) {
  const fail=(error:string)=>({history,error});
  if(text.length>MAX_POLICY_TEXT||history.length>=MAX_POLICIES)return fail('policyLimit');
  try {
    const reviewed=reviewPolicy(history,JSON.parse(text));
    if(reviewed.error)return fail('policyInvalid');
    const candidate=reviewed.history.find(p=>!history.includes(p))!;
    const last=history.at(-1)!;
    // Versions are opaque identifiers, not semver. Monotonic effective and
    // review instants plus unique versions prevent accidental rollback.
    if(Date.parse(candidate.verifiedAt)>now)return fail('policyFutureReview');
    if(candidate.effectiveAt<=last.effectiveAt||candidate.verifiedAt<last.verifiedAt)return fail('policyDowngrade');
    return {history:reviewed.history,error:null};
  } catch {return fail('policyInvalid');}
}
export function decodeHistory(text:string|null,now:number):PolicyHistory|null {
  try {
    if(text===null)return baseline;
    if(text.length>MAX_POLICY_TEXT*MAX_POLICIES)return null;
    const raw:unknown=JSON.parse(text);if(!Array.isArray(raw)||raw.length>=MAX_POLICIES)return null;
    let history=baseline;
    for(const p of raw){const r=importPolicy(history,JSON.stringify(p),now);if(r.error)return null;history=r.history;}
    return history;
  }catch{return null;}
}
export function readHistory(storage:Pick<Storage,'getItem'>|null,now:number):PolicyHistory {
  try{return decodeHistory(storage?.getItem(policyKey)??null,now)??baseline;}catch{return baseline;}
}
export function saveHistory(storage:Pick<Storage,'setItem'>|null,history:PolicyHistory):boolean {
  try {if(!storage)return false;storage.setItem(policyKey,JSON.stringify(history.slice(1)));return true;}catch{return false;}
}
export function policyView(history:PolicyHistory,now:number,staleDays:number) {
  const active=applicablePolicy(history,now)??bundledPolicy;
  const next=history.find(p=>p.effectiveAt>active.effectiveAt);
  return {active,policy:Object.freeze({...active,reviewAfterDays:Math.min(active.reviewAfterDays,staleDays)}),until:next?Date.parse(next.effectiveAt):Infinity,next};
}
export function resetHistory():PolicyHistory{return baseline;}
