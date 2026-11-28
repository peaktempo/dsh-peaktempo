import test from 'node:test';
import assert from 'node:assert/strict';
import b from '../.build/core/bundled.js';
import pl from '../.build/core/planner.js';
import ps from '../.build/core/policy-service.js';
import f from '../.build/core/forecast.js';
import e from '../.build/core/engine.js';
import n from '../.build/notifications.js';
import p from '../.build/preferences.js';
const {bundledPolicy:policy}=b, at=Date.parse, M=60000, H=60*M;
const workload={input:500000,output:100000,cacheBp:4000};
const historical={...policy,effectiveAt:'2026-01-01T00:00:00.000Z',verifiedAt:'2026-01-01T00:00:00.000Z',reviewAfterDays:366};
const request=(time,patch={})=>({now:at(time),earliest:at(time),deadline:null,durationMinutes:60,marginMinutes:0,...patch});
const candidate=(patch={})=>({...structuredClone(policy),policyVersion:'review-2',effectiveAt:'2026-11-27T00:00:00.000Z',...patch});
const store=()=>{const data=new Map();return{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),data};};
test('Beijing 10:18 to noon = 102 minutes; exact fit including safety margin and deadline',()=>{
 const r=request('2026-11-26T02:18:00Z',{durationMinutes:110,marginMinutes:10,deadline:at('2026-11-26T06:00:00Z')});
 const {slot}=pl.plan(policy,r);assert.deepEqual(slot,{start:at('2026-11-26T04:00:00Z'),end:at('2026-11-26T05:50:00Z'),reservedUntil:at('2026-11-26T06:00:00Z'),waitMs:102*M});
 assert.equal(pl.plan(policy,{...r,marginMinutes:11}).slot,null);
 assert.equal(pl.plan(policy,{...r,deadline:r.deadline-1}).slot,null);
 assert.equal(pl.plan(policy,{...r,deadline:r.now-1}).longest,null);
});
test('current off-peak, earliest start, weekend continuous and DST elapsed time',()=>{
 const r=request('2026-11-27T10:00:00Z',{durationMinutes:63*60});assert.equal(pl.plan(policy,r).slot.waitMs,0);assert.equal(pl.plan(policy,r).slot.end,at('2026-11-30T01:00:00Z'));
 const r2={...r,earliest:r.now+M};assert.equal(pl.plan(policy,r2).slot,null);
 const dst=request('2026-10-30T10:00:00Z',{durationMinutes:63*60});assert.equal(pl.plan(historical,dst).slot.end,at('2026-11-02T01:00:00Z'));
 assert.equal(pl.plan(historical,dst).slot.end-pl.plan(historical,dst).slot.start,63*H);
});
test('holiday uncertainty, calendar gap, freshness and staged boundary constrain recommendations',()=>{
 const r=request('2026-10-01T01:00:00Z',{durationMinutes:180,deadline:at('2026-10-01T04:00:00Z')});
 assert.equal(pl.plan(historical,r).slot,null);
 const confirmed={...historical,calendar:{...historical.calendar,interpretation:'confirmed'}};assert.equal(pl.plan(confirmed,r).slot.start,r.now);
 assert.equal(pl.plan(policy,request('2026-12-30T10:00:00Z')).slot,null);
 const missing={...policy,calendar:{...policy.calendar,coverage:null,holidayDates:[],makeUpWorkDates:[]}};
 assert.equal(pl.plan(missing,request('2026-11-26T04:00:00Z')).slot,null);
 const before=request('2026-11-26T23:00:00Z',{durationMinutes:61});assert.equal(pl.plan(policy,before,at('2026-11-27T00:00:00Z')).slot,null);
 assert.equal(pl.plan(policy,request('2026-11-26T02:00:00Z',{earliest:at('2026-12-04T02:00:00Z')})).slot,null);
 assert.throws(()=>pl.plan(policy,{...before,durationMinutes:0}));assert.throws(()=>pl.plan(policy,{...before,marginMinutes:-1}));
});
test('same workload run-now versus wait, exact boundary and mixed-period suppression',()=>{
 const r=request('2026-11-26T02:18:00Z');let c=pl.planCosts(policy,'deepseek-v4-flash',workload,r);
 assert.equal(c.runNow,'0.2112');assert.equal(c.wait,'0.1056');assert.equal(c.savings,'0.1056');
 c=pl.planCosts(policy,'deepseek-flash',workload,{...r,durationMinutes:102});assert.equal(c.runNow,'0.2112');
 c=pl.planCosts(policy,'deepseek-flash',workload,{...r,durationMinutes:103});assert.equal(c.runNow,null);assert.equal(c.savings,null);
 c=pl.planCosts(policy,'deepseek-flash',workload,request('2026-11-26T04:30:00Z'));assert.equal(c.runNow,'0.1056');assert.equal(c.savings,'0');
 c=pl.planCosts(policy,'deepseek-flash',workload,{...r,earliest:r.now+M});assert.equal(c.runNow,null);
});
test('policy import rejects invalid, duplicate, future verification and downgrade; preserves last good',()=>{
 const h=ps.resetHistory(),now=at('2026-11-26T10:00:00Z');
 for(const text of ['{',JSON.stringify({schemaVersion:2}),JSON.stringify(policy),JSON.stringify(candidate({currency:'EUR'})),JSON.stringify(candidate({verifiedAt:'2026-11-27T00:00:00.000Z'})),JSON.stringify(candidate({effectiveAt:'2026-11-25T00:00:00.000Z'})),JSON.stringify(candidate({verifiedAt:'2026-11-25T00:00:00.000Z'})),' '.repeat(ps.MAX_POLICY_TEXT+1)]){const r=ps.importPolicy(h,text,now);assert.ok(r.error);assert.equal(r.history,h);}
 const bad=candidate();bad.models[1].aliases=[bad.models[0].aliases[0]];assert.equal(ps.importPolicy(h,JSON.stringify(bad),now).history,h);
 const good=ps.importPolicy(h,JSON.stringify(candidate()),now);assert.equal(good.error,null);assert.equal(good.history.length,2);assert.ok(Object.isFrozen(good.history[1]));
 const duplicate=ps.importPolicy(good.history,JSON.stringify(candidate()),now);assert.equal(duplicate.history,good.history);
});
test('staged policy activation, forecast cutoff, stricter stale handling and offline persistence',()=>{
 const now=at('2026-11-26T10:00:00Z'),h=ps.importPolicy(ps.resetHistory(),JSON.stringify(candidate()),now).history;
 const old=ps.policyView(h,now,5);assert.equal(old.active,policy);assert.equal(old.policy.reviewAfterDays,5);assert.equal(old.until,at('2026-11-27T00:00:00Z'));
 const [day,next]=f.forecast(old.policy,'2026-11-26','UTC',2,old.until);assert.ok(day.verifiedOffPeakMs>0);assert.equal(next.verifiedOffPeakMs,0);assert.equal(next.spans[0].evaluation.period,'unknown');
 assert.equal(ps.policyView(h,old.until-1,366).active,policy);assert.equal(ps.policyView(h,old.until,366).active.policyVersion,'review-2');
 const s=store();assert.ok(ps.saveHistory(s,h));assert.deepEqual(ps.readHistory(s,now),h);assert.equal(ps.readHistory(null,now)[0],policy);
 s.setItem(ps.policyKey,'invalid');assert.equal(ps.readHistory(s,now)[0],policy);
 const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};assert.equal(ps.saveHistory(denied,h),false);assert.equal(ps.readHistory(denied,now)[0],policy);
 assert.equal(e.evaluate(old.policy,now+5*24*H).freshness,'stale');assert.equal(ps.policyView(h,now,366).policy.reviewAfterDays,30);
});
test('extended bundled calendar replaces the previous baseline without discarding manual policies',()=>{
 const previous=structuredClone(policy);
 previous.policyVersion='deepseek-2026-11-26.1';
 previous.calendar.version='CN-StateCouncil-2025-7-2026';
 previous.calendar.coverage.until='2027-01-01';
 previous.calendar.holidayDates=previous.calendar.holidayDates.filter(d=>d<'2027-01-01');
 previous.calendar.makeUpWorkDates=previous.calendar.makeUpWorkDates.filter(d=>d<'2027-01-01');
 previous.calendar.sources=previous.calendar.sources.slice(0,2);
 const s=store(),now=at('2026-11-26T10:00:00Z');
 assert.ok(ps.saveHistory(s,[previous]));
 assert.equal(ps.readHistory(s,now)[0],policy);
 assert.equal(ps.readHistory(s,now)[0].calendar.coverage.until,'2028-01-01');
 const manual=candidate({calendar:structuredClone(previous.calendar)});
 assert.ok(ps.saveHistory(s,[previous,manual]));
 const restored=ps.readHistory(s,now);
 assert.equal(restored[0],policy);
 assert.deepEqual(restored[1],manual);
 assert.equal(ps.policyView(restored,at('2026-11-27T02:00:00Z'),30).active.policyVersion,manual.policyVersion);
});

test('provider unknown and third-party never get personal rates, even with official alias',()=>{
 const now=at('2026-11-26T02:00:00Z');for(const kind of ['unknown','other'])for(const modelId of ['deepseek-v4-flash','custom-model']){const v=e.evaluate(policy,now,{kind,modelId});assert.equal(v.rates,null);assert.equal(v.applicability,kind==='other'?'unsupported':'reference-only');}
 assert.equal(e.evaluate(policy,now,{kind:'official-deepseek-api',modelId:'deepseek-v4-flash'}).modelId,'deepseek-flash');
});
const settings={...n.reminderDefaults,enabled:true,start:true,end:true,lead:true,leadMinutes:10};
test('reminder candidates verified only; lead/start/end and quiet hours including midnight',()=>{
 const from=at('2026-11-26T03:49:00Z'),until=at('2026-11-26T06:01:00Z');
 const items=n.reminders(policy,from,until,settings);assert.deepEqual(items.map(x=>[x.kind,x.at]),[['lead',at('2026-11-26T03:50:00Z')],['start',at('2026-11-26T04:00:00Z')],['lead',at('2026-11-26T05:50:00Z')],['end',at('2026-11-26T06:00:00Z')]]);
 assert.deepEqual(n.reminders(policy,at('2026-12-29T01:00:00Z'),at('2026-12-30T06:01:00Z'),settings),[]);
 const q={...settings,quiet:true};assert.ok(n.quietAt(at('2026-11-26T23:00:00Z'),'UTC',q));assert.ok(n.quietAt(at('2026-11-26T06:59:00Z'),'UTC',q));assert.ok(!n.quietAt(at('2026-11-26T07:00:00Z'),'UTC',q));assert.ok(n.quietAt(at('2026-11-26T15:00:00Z'),'Asia/Shanghai',q));
});
test('scheduler skips missed sleep/backwards events, reschedules on preference change and disposes',()=>{
 const events=[],changes=[];const s=n.createReminderScheduler(x=>events.push(x),()=>changes.push(1));const transition=at('2026-11-26T04:00:00Z');
 const tick=(now,opts=settings,until=Infinity)=>s.tick(now,policy,until,opts,'UTC');
 tick(transition-1000);tick(transition);assert.equal(events.length,1);assert.equal(events[0].kind,'start');
 tick(transition+2*H);assert.equal(events.length,1);assert.ok(changes.length>=2);
 tick(transition-1000);tick(transition,{...settings,enabled:false});assert.equal(events.length,1);
 tick(transition-1000,settings,transition);tick(transition,settings,transition);assert.equal(events.length,1);
 s.reset();tick(transition-1000,{...settings,quiet:true,quietFrom:'00:00',quietTo:'07:00'});tick(transition,{...settings,quiet:true,quietFrom:'00:00',quietTo:'07:00'});assert.equal(events.length,1);
 s.dispose();tick(transition-1000);tick(transition);assert.equal(events.length,1);
});
test('dedup shared storage, denied storage and per-activation fallback',()=>{
 const event={key:'test:1:start',at:1000,transition:1000,kind:'start',to:'off-peak'},s=store();assert.ok(n.claimReminder(s,new Set(),event,1000));assert.ok(!n.claimReminder(s,new Set(),event,1000));
 const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');}},seen=new Set();assert.ok(n.claimReminder(denied,seen,event,1000));assert.ok(!n.claimReminder(denied,seen,event,1000));
});
test('new preferences validate, default disabled and preserve prior settings',()=>{
 const s=store(),d=p.readPreferences(s);assert.equal(d.reminders.enabled,false);assert.equal(d.updateMode,'offline');
 p.savePreferences(s,{...d,durationMinutes:120,marginMinutes:15,staleDays:7,updateMode:'manual',reminders:{...settings,quiet:true}});const x=p.readPreferences(s);assert.equal(x.durationMinutes,120);assert.equal(x.staleDays,7);assert.equal(x.reminders.enabled,true);
 s.setItem(p.preferenceKey,JSON.stringify({...x,staleDays:0,durationMinutes:0,marginMinutes:-2,updateMode:'automatic',reminders:{enabled:'yes',leadMinutes:999,quietFrom:'99:99'}}));const y=p.readPreferences(s);assert.equal(y.staleDays,30);assert.equal(y.durationMinutes,60);assert.equal(y.marginMinutes,10);assert.equal(y.updateMode,'offline');assert.equal(y.reminders.enabled,false);assert.equal(y.reminders.leadMinutes,10);assert.equal(y.reminders.quietFrom,'22:00');
});
test('browser fallback permission denial, queued delivery cancellation and native notification disposal',async()=>{
 const oldNotification=Object.getOwnPropertyDescriptor(globalThis,'Notification'),oldNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 const originalNow=Date.now;let now=at('2026-11-26T04:00:00Z'),created=[],queued=[],requests=0;
 class FakeNotification{static permission='denied';static async requestPermission(){requests++;return this.permission;}constructor(title,options){this.title=title;this.options=options;this.closed=false;created.push(this);}close(){this.closed=true;this.onclose?.();}}
 try{
  Date.now=()=>now;Object.defineProperty(globalThis,'Notification',{configurable:true,value:FakeNotification});Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request(name,options,fn){assert.equal(name,n.reminderKey);assert.equal(options.ifAvailable,true);queued.push(fn);return Promise.resolve();}}}});
  const s=store(),event={key:'policy:transition:start',at:now,transition:now,kind:'start',to:'off-peak'};
  const d=n.browserReminderDelivery(()=>s,()=> 'Reference only');d.deliver(event);assert.equal(queued.length,0);assert.equal(requests,0);assert.equal(await n.requestReminderPermission(),'denied');assert.equal(requests,1);
  FakeNotification.permission='granted';d.deliver(event);d.cancel();queued.shift()({});assert.equal(created.length,0);
  d.deliver(event);queued.shift()({});assert.equal(created.length,1);assert.equal(created[0].options.body,'Reference only');
  const other=n.browserReminderDelivery(()=>s,()=> 'Reference only');other.deliver(event);queued.shift()({});assert.equal(created.length,1);
  const later={...event,key:'other'};d.deliver(later);d.dispose();assert.ok(created[0].closed);queued.shift()({});assert.equal(created.length,1);d.deliver(later);assert.equal(queued.length,0);other.dispose();
 }finally{Date.now=originalNow;if(oldNotification)Object.defineProperty(globalThis,'Notification',oldNotification);else delete globalThis.Notification;if(oldNavigator)Object.defineProperty(globalThis,'navigator',oldNavigator);else delete globalThis.navigator;}
});

 test('planner weekend advice follows UTC schedule while holidays use Beijing civil dates',()=>{
  assert.equal(pl.planningDates(policy,at('2026-11-27T16:00:00Z')).weekend,false); // Saturday in Beijing
  assert.equal(pl.planningDates(policy,at('2026-11-28T00:00:00Z')).weekend,true);
  assert.equal(pl.planningDates(policy,at('2026-11-29T16:00:00Z')).weekend,true); // Monday in Beijing
  assert.equal(pl.planningDates(policy,at('2026-11-30T00:00:00Z')).weekend,false);
  assert.equal(pl.planningDates(historical,at('2026-09-30T16:00:00Z')).holiday,true);
  assert.equal(pl.planningDates(historical,at('2026-09-30T15:59:59Z')).holiday,false);
 });
