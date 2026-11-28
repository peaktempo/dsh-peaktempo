import { intervals } from './core/engine.js';
import type { Policy } from './core/policy.js';
import { DAY } from './core/time.js';
import { MINUTE } from './core/planner.js';
export interface ReminderSettings { enabled:boolean; start:boolean; end:boolean; lead:boolean; leadMinutes:number; quiet:boolean; quietFrom:string; quietTo:string }
export const reminderDefaults:ReminderSettings={enabled:false,start:true,end:false,lead:false,leadMinutes:10,quiet:false,quietFrom:'22:00',quietTo:'07:00'};
export interface Reminder { key:string; at:number; transition:number; kind:'start'|'end'|'lead'; to:'peak'|'off-peak' }
export function reminders(policy:Policy,from:number,until:number,p:ReminderSettings):Reminder[] {
  if(!p.enabled||until<=from)return [];
  const spans=intervals(policy,from-1,until), result:Reminder[]=[];
  for(let i=1;i<spans.length;i++){
    const a=spans[i-1]!,b=spans[i]!,to=b.evaluation.period;
    if(a.evaluation.confidence!=='verified'||b.evaluation.confidence!=='verified'||a.evaluation.period===to||to==='unknown')continue;
    const push=(kind:Reminder['kind'],at:number)=>{if(at>=from)result.push({key:`${policy.policyVersion}:${b.start}:${kind}`,at,transition:b.start,kind,to});};
    if(to==='off-peak'?p.start:p.end)push(to==='off-peak'?'start':'end',b.start);
    if(p.lead)push('lead',b.start-p.leadMinutes*MINUTE);
  }
  return result.sort((a,b)=>a.at-b.at);
}
export function quietAt(at:number,zone:string,p:ReminderSettings):boolean {
  if(!p.quiet)return false;
  const time=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(at);
  return p.quietFrom===p.quietTo|| (p.quietFrom<p.quietTo?time>=p.quietFrom&&time<p.quietTo:time>=p.quietFrom||time<p.quietTo);
}
// One subscriber of the activation clock. A long resume or reverse clock jump
// reschedules without replay; settings/policy changes invalidate queued delivery.
export function createReminderScheduler(deliver:(event:Reminder)=>void,onReschedule:()=>void=()=>{}) {
  let last:number|null=null,queue:Reminder[]=[],signature='',refresh=0,disposed=false;
  return {tick(now:number,policy:Policy,until:number,p:ReminderSettings,zone:string){
    if(disposed)return;
    const key=JSON.stringify([policy.policyVersion,policy.reviewAfterDays,until,p,zone]);
    if(last===null||now<last||now-last>15000||key!==signature){
      onReschedule();signature=key;refresh=now+DAY;queue=reminders(policy,now,Math.min(until,now+2*DAY),p);last=now;return;
    }
    const due=queue.filter(e=>e.at>last!&&e.at<=now);queue=queue.filter(e=>e.at>now);last=now;
    const event=due.at(-1);if(event&&!quietAt(now,zone,p))deliver(event);
    if(now>=refresh){refresh=now+DAY;queue=reminders(policy,now+1,Math.min(until,now+2*DAY),p);}
  },reset(){last=null;queue=[];signature='';},dispose(){disposed=true;queue=[];}};
}
export const reminderKey='peaktempo.reminder-dedup.v1';
// Called under Web Locks when available. Without locks localStorage is best
// effort across windows, plus activation memory; storage failure is harmless.
export function claimReminder(store:Pick<Storage,'getItem'|'setItem'>|null,seen:Set<string>,event:Reminder,now:number):boolean {
  if(seen.has(event.key))return false;
  if(seen.size>=256)seen.clear();seen.add(event.key);
  try{
    const raw:unknown=JSON.parse(store?.getItem(reminderKey)??'{}');
    const entries=raw&&typeof raw==='object'&&!Array.isArray(raw)?Object.entries(raw).filter(([,at])=>typeof at==='number'&&at>now-14*DAY&&at<=now+DAY):[];
    const data=Object.fromEntries(entries.slice(-255));if(Object.hasOwn(data,event.key))return false;
    data[event.key]=now;store?.setItem(reminderKey,JSON.stringify(data));
  }catch{}
  return true;
}
export function notificationPermission():NotificationPermission|'unsupported' {
  try{return typeof Notification==='undefined'?'unsupported':Notification.permission;}catch{return 'unsupported';}
}
export async function requestReminderPermission():Promise<NotificationPermission|'unsupported'> {
  try{return typeof Notification==='undefined'?'unsupported':await Notification.requestPermission();}catch{return 'denied';}
}
export function browserReminderDelivery(storage:()=>Storage|null,translate:(event:Reminder)=>string) {
  const seen=new Set<string>(),opened=new Set<Notification>();let generation=0,disposed=false;
  const cancel=()=>{generation++;for(const n of opened)try{n.close();}catch{}opened.clear();};
  return {deliver(event:Reminder){
    if(disposed||notificationPermission()!=='granted')return;
    const current=generation;
    const send=()=>{if(disposed||generation!==current||notificationPermission()!=='granted'||Date.now()-event.at>15000||Date.now()<event.at)return;
      if(!claimReminder(storage(),seen,event,Date.now()))return;
      try{for(const prior of opened)prior.close();opened.clear();const n=new Notification('PeakTempo',{body:translate(event),tag:event.key});opened.add(n);n.onclose=()=>opened.delete(n);}catch{}
    };
    try{if(typeof navigator!=='undefined'&&navigator.locks){void navigator.locks.request(reminderKey,{ifAvailable:true},lock=>{if(lock)send();}).catch(()=>{});}else send();}catch{}
  },cancel,dispose(){disposed=true;cancel();seen.clear();}};
}
