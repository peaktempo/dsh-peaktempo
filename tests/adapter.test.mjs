import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import clockModule from '../.build/clock.js';
import presentation from '../.build/presentation.js';
import bundleModule from '../.build/core/bundled.js';
const { createClock } = clockModule;

test('one shared clock, wake and backward wall-clock changes, idempotent cleanup', () => {
  let now=1000, tick, wake, timers=0, wakes=0, callsA=0, callsB=0;
  const clock=createClock({ now:()=>now, everySecond(fn){ tick=fn; timers++; return ()=>timers--; }, onWake(fn){ wake=fn; wakes++; return ()=>wakes--; } });
  const offA=clock.subscribe(()=>callsA++), offB=clock.subscribe(()=>callsB++);
  assert.equal(timers,1); assert.equal(wakes,1);
  now=64000; wake(); assert.equal(clock.getSnapshot(),64000); assert.equal(callsA,1); assert.equal(callsB,1);
  now=2000; tick(); assert.equal(clock.getSnapshot(),2000);
  offA(); now=3000; tick(); assert.equal(callsA,2); assert.equal(callsB,3);
  offB(); clock.dispose(); clock.dispose(); assert.equal(timers,0); assert.equal(wakes,0);
  now=9000; tick(); assert.equal(clock.getSnapshot(),3000);
  clock.subscribe(()=>assert.fail('disposed subscription')); wake();
});

test('clock initialization failure releases an already allocated timer', () => {
  let active=0;
  assert.throws(()=>createClock({now:()=>0,everySecond(){active++;return()=>active--;},onWake(){throw Error('wake failed');}}),/wake failed/);
  assert.equal(active,0);
});

test('legacy display mode survives local storage failures; discount is policy driven', () => {
  const data=new Map();
  const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  assert.equal(presentation.readMode(storage),'compact');
  const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
  assert.equal(presentation.readMode(denied),'compact');
  assert.equal(presentation.discountPercent(bundleModule.bundledPolicy),50);
  const different=structuredClone(bundleModule.bundledPolicy); different.models[0].offPeak.output='0.4';
  assert.equal(presentation.discountPercent(different),null);
});

function target() {
  const listeners = new Map();
  return { listeners, addEventListener(k,fn){let set=listeners.get(k);if(!set)listeners.set(k,set=new Set());set.add(fn);},removeEventListener(k,fn){listeners.get(k)?.delete(fn);},fire(k,event){for(const fn of listeners.get(k)??[])fn(event);} };
}

// Contract fake verifies original adapter wiring, not actual DSH registration/rendering.
function bundleHarness(localStorage=null) {
  let definition, timers=new Set(), now=Date.parse('2026-11-26T02:00:00Z'), nextTimer=0;
  const window={...target(),setInterval(fn){const id=++nextTimer;timers.add(id);return id;},clearInterval(id){timers.delete(id);},__ModuleLoader__:{load(d){definition=d;}}};
  Object.defineProperty(window,'localStorage',{get(){if(localStorage)return localStorage;throw Error('storage denied');}});
  const document={...target(),visibilityState:'visible'};
  let hooks=new Map(), hookKey, cursor=0, subscriptions=[], effectQueue=null;
  function renderComponent(component,props,key=component,runEffects=false){hookKey=key;cursor=0;if(!hooks.has(key))hooks.set(key,[]);effectQueue=runEffects?[]:null;const tree=component(props);const pending=effectQueue;effectQueue=null;pending?.forEach(fn=>fn());return tree;}
  const React={Fragment:'fragment',createElement(type,props,...children){return{type,props:props??{},children};},
    useSyncExternalStore(subscribe,getSnapshot){subscriptions.push(subscribe(()=>{}));return getSnapshot();},
    useState(initial){const slots=hooks.get(hookKey),i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return[slots[i],fn=>{slots[i]=typeof fn==='function'?fn(slots[i]):fn;}];},useMemo(fn){return fn();},useRef(initial=null){const slots=hooks.get(hookKey),i=cursor++;return slots[i]??(slots[i]={current:initial});},useId(){return ':pw:';},useEffect(fn){if(effectQueue)effectQueue.push(fn);}};
  class FakeDate extends Date { static now(){ return now; } }
  vm.runInNewContext(readFileSync('dist/client.js','utf8'),{window,document,Intl,Date:FakeDate,Set,Map,structuredClone,URL});
  assert.equal(definition.id,'dsh-peaktempo');
  const plugin=definition.factory(id=>{assert.equal(id,'react');return React;});
  assert.equal(timers.size,0); assert.equal(window.listeners.size,0); // no factory side effects
  let effects=[],owners=[],registrations=new Set(),dict,activeLocale='en';
  const ctx={effect(fn){effects.push(fn());},locale:{getSnapshot(){return {active:activeLocale};},register(ns,dictionaries){assert.equal(ns,'peaktempo');dict=dictionaries;return()=>{dict=null;};}},
    slots:{inject(owner,callback){assert.equal(owner,'conversation.session.header.utilities');owners.push(callback);callback();},
      register(options,component){const registration={options,component};registrations.add(registration);return()=>registrations.delete(registration);}}};
  return {plugin,ctx,timers,window,document,registrations,owners,get dict(){return dict;},setNow(n){now=n;},
    render(locale='en'){activeLocale=locale;const registration=[...registrations][0];return renderComponent(registration.component,{t:key=>dict[locale][key]});},
    renderComponent,
    rerender(){for(const unsubscribe of subscriptions)unsubscribe();subscriptions=[];},
    collapse(){registrations.clear();},expand(){for(const callback of owners)callback();},
    disable(){for(const unsubscribe of subscriptions)unsubscribe();subscriptions=[];for(const dispose of effects.reverse())dispose();effects=[];registrations.clear();owners=[];hooks.clear();}};
}

test('built loader is lazy; activation, slot owner collapse and disable/re-enable do not duplicate resources', () => {
  const h=bundleHarness(); h.plugin.apply(h.ctx);
  assert.equal(h.timers.size,1); assert.equal(h.registrations.size,1);
  assert.equal(h.window.listeners.get('focus').size,1); assert.equal(h.document.listeners.get('visibilitychange').size,1);
  const registration=[...h.registrations][0]; assert.equal(registration.options.locale,'peaktempo'); assert.equal(registration.options.id,'peaktempo');
  h.collapse(); h.expand(); assert.equal(h.registrations.size,1); assert.equal(h.timers.size,1);
  h.disable(); assert.equal(h.timers.size,0); assert.equal(h.registrations.size,0); assert.equal(h.dict,null);
  for(const set of [...h.window.listeners.values(),...h.document.listeners.values()])assert.equal(set.size,0);
  h.plugin.apply(h.ctx); assert.equal(h.timers.size,1); assert.equal(h.registrations.size,1);
  h.disable(); assert.equal(h.timers.size,0);
});

test('chip reference timeline, transition-first tooltip, fixed colors/language, neutral billing and wake resync', () => {
  const harness=bundleHarness(); harness.plugin.apply(harness.ctx);
  let tree=harness.render(), button=tree.children[1];
  assert.equal(button.type,'button'); assert.equal(button.props['data-tone'],'unknown');
  assert.equal(button.props['data-appearance'],'host');assert.equal(tree.children[2].props['data-appearance'],'host');
  const styles=tree.children[0].children[0];assert.match(styles,/\.peaktempo-chip\{[^}]*font-size:10px/);assert.match(styles,/\.peaktempo-label\{font-weight:700/);assert.doesNotMatch(styles,/\.peaktempo-ref\{/);assert.match(styles,/\.peaktempo-mini\{[^}]*width:68px/);assert.match(styles,/\.peaktempo-mini \.peaktempo-marker\{[^}]*width:2px;background:var\(--pt-marker,CanvasText\);box-shadow:none/);assert.match(styles,/--pt-bg:#141414;--pt-surface:#1C1C1C;--pt-text:#CCCCCC;--pt-muted:#999999/);
  assert.equal(button.props['data-palette'],'enterprise');assert.equal(button.props['data-patterns'],'false');assert.match(tree.children[0].children[0],/\.peaktempo-mini\{[^}]*height:7px/);
  assert.match(button.props['aria-label'],/Official reference only/); assert.match(button.props.title,/Active provider billing is unverified/);
  assert.match(button.props.title.split('\n')[0],/^Next: Off-peak/);
  assert.equal(button.props.title.split('\n')[1],'off-peak = 50% lower token rates');
  assert.equal(button.children[1].children[0],'Peak'); assert.equal(button.children.length,2);
  assert.equal(button.children[0].props.className,'peaktempo-mini');
  assert.ok(button.children[0].children[0].some(s=>s.props['data-tone']==='peak'));
  assert.ok(button.children[0].children[0].some(s=>s.props['data-tone']==='off-peak'));
  const marker=button.children[0].children[1].props.style.left;
  assert.equal(button.props['aria-expanded'],false);
  button.props.onClick(); harness.rerender(); tree=harness.render(); button=tree.children[1];
  assert.equal(button.props['aria-expanded'],true); assert.equal(tree.children[2].props.popover,'auto');
  assert.equal(tree.children[2].props.role,'dialog');const close=tree.children[2].children[0].children[0].children[1];assert.equal(close.props.className,'peaktempo-close');assert.equal(close.props['aria-label'],'Close');assert.equal(close.children[0].type,'svg'); assert.equal(button.props['aria-controls'],tree.children[2].props.id);
  const dash=tree.children[2].children[0].children[1];
  dash.props.update({...dash.props.prefs,schedulePatterns:true,language:'zh'}); harness.rerender(); tree=harness.render(); button=tree.children[1];
  assert.equal(button.props['data-palette'],'enterprise'); assert.equal(tree.children[2].props['data-palette'],'enterprise');assert.equal(button.props['data-patterns'],'true');assert.equal(tree.children[2].props['data-patterns'],'true');
  assert.match(button.props.title,/非高峰/); assert.equal(button.children[1].children[0],'高峰');
  dash.props.update({...dash.props.prefs,schedulePatterns:false,language:'en'});harness.rerender();tree=harness.render();button=tree.children[1];
  assert.equal(button.props['data-palette'],'enterprise');assert.equal(tree.children[2].props['data-palette'],'enterprise');assert.equal(button.props['data-patterns'],'false');assert.equal(tree.children[2].props['data-patterns'],'false');
  assert.equal(button.children[1].children[0],'Peak');
  let stopped=false; tree.children[2].props.onKeyDown({key:'Escape',preventDefault(){},stopPropagation(){stopped=true;}});
  assert.equal(stopped,true); harness.rerender(); tree=harness.render(); assert.equal(tree.children[1].props['aria-expanded'],false);
  harness.setNow(Date.parse('2026-11-26T04:00:00Z')); harness.window.fire('focus'); harness.rerender(); tree=harness.render(); button=tree.children[1];
  assert.equal(button.children[1].children[0],'Off-peak'); assert.notEqual(button.children[0].children[1].props.style.left,marker);
  harness.setNow(Date.parse('2028-01-03T02:00:00Z')); harness.window.fire('pageshow'); harness.rerender(); tree=harness.render();
  assert.match(tree.children[1].props.title,/Date outside verified calendar coverage/);
  assert.match(tree.children[1].props.title,/Pricing reference needs review/);
  assert.doesNotMatch(tree.children[1].props.title,/50% lower/);
  assert.equal(tree.children[1].props['data-tone'],'unknown');
  harness.disable();
});

test('fixed verified schedule colors and independent pattern control update both chip and panel',()=>{
 const harness=bundleHarness();harness.plugin.apply(harness.ctx);let tree=harness.render();tree.children[1].props.onClick();
 const render=()=>{harness.rerender();tree=harness.render();const dash=tree.children[2].children[0].children[1];const d=harness.renderComponent(dash.type,dash.props,'dash');return d;};
 let d=render();d.children[0].children[0][5].props.onClick();
 const settings=()=>{const d=render();const node=d.children[1].children[4].children[0];return harness.renderComponent(node.type,node.props,'settings');};
 let s=settings();let patterns=s.children[2].children[0];
 assert.equal(patterns.props.checked,false);
 assert.equal(s.children[1].children.length,4);
 const appearance=s.children[1].children[3].children[1];assert.equal(appearance.props.value,'host');assert.equal(appearance.children[0][0].children[0],'Automatic');appearance.props.onChange({target:{value:'light'}});s=settings();assert.equal(tree.children[2].props['data-appearance'],'light');assert.equal(tree.children[1].props['data-appearance'],'host');
 patterns.props.onChange({target:{checked:true}});s=settings();assert.equal(s.children[2].children[0].props.checked,true);assert.equal(tree.children[1].props['data-patterns'],'true');assert.equal(tree.children[2].props['data-patterns'],'true');
 s.children[2].children[0].props.onChange({target:{checked:false}});s=settings();assert.equal(s.children[2].children[0].props.checked,false);
 assert.equal(tree.children[1].props['data-palette'],'enterprise');assert.equal(tree.children[2].props['data-palette'],'enterprise');assert.equal(tree.children[2].props['data-patterns'],'false');harness.disable();
});

test('all ten language choices render the chip and overview description without new host locale contracts',()=>{
 const harness=bundleHarness();harness.plugin.apply(harness.ctx);let tree=harness.render();tree.children[1].props.onClick();harness.rerender();tree=harness.render();
 const locales=['en','zh','es','de','fr','ja','ko','pt','ru','id'];
 const registered=Object.keys(harness.dict).sort();assert.deepEqual(registered,['en','zh']);
 for(const code of locales){
   const dash=tree.children[2].children[0].children[1];dash.props.update({...dash.props.prefs,language:code});harness.rerender();tree=harness.render();
   const meta=JSON.parse(readFileSync(`locale/${code}.json`,'utf8')).meta;
   assert.equal(meta.title,'PeakTempo');
   const chip=tree.children[1];assert.equal(chip.props.lang,code==='zh'?'zh-CN':code);assert.equal(tree.children[2].props.lang,chip.props.lang);
   assert.match(chip.props.title,/50/);assert.doesNotMatch(chip.props.title,/\{percent\}|\bbilling\b(?! is unverified)/i);
   const d=tree.children[2].children[0].children[1];assert.equal(d.props.t('description'),meta.description);assert.notEqual(d.props.t('billing'),'billing');
   assert.notEqual(d.props.t('providerAdvice'),'providerAdvice');
 }
 const dash=tree.children[2].children[0].children[1];dash.props.update({...dash.props.prefs,language:'host'});harness.rerender();tree=harness.render('ja-JP');assert.equal(tree.children[1].props.lang,'ja');
 harness.rerender();tree=harness.render('xx');assert.equal(tree.children[1].props.lang,'en');harness.disable();
});

test('navigation keeps calculator and planner state and hides inactive sections',()=>{
 const harness=bundleHarness();harness.plugin.apply(harness.ctx);let tree=harness.render();tree.children[1].props.onClick();harness.rerender();tree=harness.render();
 const dash=tree.children[2].children[0].children[1];
 const renderDash=()=>harness.renderComponent(dash.type,dash.props,'dash',true);
 let d=renderDash();const nav=()=>d.children[0].children[0];const calc=()=>d.children[1].children[3];
 assert.equal(d.children[0].type,'nav');assert.equal(d.children[1].props.tabIndex,-1);assert.equal(d.children[1].props.role,'region');
 let focused=0;const scroll={scrollTop:90,focus(options){assert.equal(options.preventScroll,true);focused++;}};d.children[1].props.ref.current=scroll;
 assert.equal(nav().length,6);assert.equal(nav()[0].props['aria-pressed'],true);assert.equal(d.children[1].children[0].props.hidden,false);
 assert.equal(nav().map(button=>button.props['aria-controls']).join(','),'peaktempo-section-overview,peaktempo-section-rates,peaktempo-section-forecast,peaktempo-section-calculator,peaktempo-section-planner,peaktempo-section-preferences');assert.equal(d.children[1].children[0].props.id,'peaktempo-section-overview');
 nav()[3].props.onClick();d=renderDash();assert.equal(scroll.scrollTop,0);assert.equal(focused,1);assert.equal(d.children[1].props['aria-label'],'Calculator');assert.equal(nav()[3].props['aria-pressed'],true);assert.equal(d.children[1].children[0].props.hidden,true);
 const renderCalc=()=>harness.renderComponent(calc().type,calc().props,'calc');
 let c=renderCalc();assert.equal(c.children[0].props.hidden,false);assert.equal(c.children[1].props.hidden,true);assert.equal(c.children[0].props.id,'peaktempo-section-calculator');assert.equal(c.children[1].props.id,'peaktempo-section-planner');
 const input=c.children[0].children[1].children[1].children[1];input.props.onChange({target:{value:'12345'}});
 nav()[4].props.onClick();d=renderDash();c=renderCalc();assert.equal(c.children[0].props.hidden,true);assert.equal(c.children[1].props.hidden,false);
 let planner=c.children[1].children[2];assert.equal(planner.props.workload.input,12345);
 let p=harness.renderComponent(planner.type,planner.props,'planner');p.children[2].children[0].children[1].props.onChange({target:{value:'90'}});
 nav()[3].props.onClick();d=renderDash();c=renderCalc();assert.equal(c.children[0].children[1].children[1].children[1].props.value,'12345');
 c.children[0].children[1].children[1].children[1].props.onChange({target:{value:'invalid'}});
 nav()[4].props.onClick();d=renderDash();c=renderCalc();planner=c.children[1].children[2];assert.equal(planner.props.workload,null);
 p=harness.renderComponent(planner.type,planner.props,'planner');assert.equal(p.children[2].children[0].children[1].props.value,'90');harness.disable();
});

test('manual policy import through the dashboard stages future rates and switches on shared-clock wake',()=>{
 const harness=bundleHarness();harness.plugin.apply(harness.ctx);let tree=harness.render();tree.children[1].props.onClick();harness.rerender();tree=harness.render();
 const dash=()=>tree.children[2].children[0].children[1].props;
 assert.equal(dash().policy.policyVersion,bundleModule.bundledPolicy.policyVersion);
 const future=structuredClone(bundleModule.bundledPolicy);future.policyVersion='fixture-v2';future.effectiveAt='2026-11-26T02:30:00.000Z';future.models[0].peak.output='2.00';
 assert.equal(dash().review(JSON.stringify(future)),'policyManualRequired');dash().update({...dash().prefs,updateMode:'manual'});harness.rerender();tree=harness.render();
 assert.equal(dash().review(JSON.stringify(future)),'policyMemory');harness.rerender();tree=harness.render();assert.equal(dash().staged.policyVersion,'fixture-v2');assert.equal(dash().policy.models[0].peak.output,'1.20');assert.match(tree.children[1].props.title,/Next staged policy/);
 harness.setNow(Date.parse(future.effectiveAt));harness.window.fire('focus');harness.rerender();tree=harness.render();assert.equal(dash().policy.models[0].peak.output,'2.00');assert.equal(dash().staged,undefined);
 assert.equal(dash().review('{broken'),'policyInvalid');harness.rerender();tree=harness.render();assert.equal(dash().policy.policyVersion,'fixture-v2');
 assert.equal(dash().resetPolicies(),'policyMemory');harness.rerender();tree=harness.render();assert.equal(dash().policy.policyVersion,bundleModule.bundledPolicy.policyVersion);harness.disable();assert.equal(harness.timers.size,0);
});

test('same-origin PeakTempo storage changes refresh policy/preferences; invalid changes are ignored and listener disposed',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const harness=bundleHarness(storage);harness.plugin.apply(harness.ctx);let tree=harness.render();tree.children[1].props.onClick();harness.rerender();tree=harness.render();
 const dash=()=>tree.children[2].children[0].children[1].props;
 const prefKey='peaktempo.preferences.v2',policyKey='peaktempo.policies.v1';
 const prefs={...dash().prefs,mode:'minimal',reminders:{...dash().prefs.reminders,enabled:true}};storage.setItem(prefKey,JSON.stringify(prefs));
 harness.window.fire('storage',{key:prefKey,storageArea:{},newValue:JSON.stringify(prefs)});harness.rerender();tree=harness.render();assert.equal(dash().prefs.mode,'compact');
 harness.window.fire('storage',{key:prefKey,storageArea:storage,newValue:JSON.stringify(prefs)});harness.rerender();tree=harness.render();assert.equal(dash().prefs.mode,'minimal');assert.equal(dash().prefs.reminders.enabled,true);
 const future=structuredClone(bundleModule.bundledPolicy);future.policyVersion='other-window';future.effectiveAt='2026-11-26T02:30:00.000Z';
 harness.window.fire('storage',{key:policyKey,storageArea:storage,newValue:JSON.stringify([future])});harness.rerender();tree=harness.render();assert.equal(dash().staged.policyVersion,'other-window');
 harness.window.fire('storage',{key:policyKey,storageArea:storage,newValue:'{bad'});harness.rerender();tree=harness.render();assert.equal(dash().staged.policyVersion,'other-window');
 harness.window.fire('storage',{key:policyKey,storageArea:storage,newValue:'[]'});harness.rerender();tree=harness.render();assert.equal(dash().staged,undefined);
 harness.disable();assert.equal(harness.window.listeners.get('storage').size,0);assert.equal(harness.timers.size,0);
});


test('short transitions use the selected civil timezone and relative days',()=>{
 const t=k=>({todayRelative:'today',tomorrowRelative:'tomorrow',transitionAt:'at',transitionOn:'on'})[k];
 const now=Date.parse('2026-11-27T07:19:00Z');
 assert.equal(presentation.shortTransition(Date.parse('2026-11-27T10:00:00Z'),now,'Europe/Belgrade','en',false,t),'at 11:00 today');
 assert.equal(presentation.shortTransition(Date.parse('2026-11-27T23:30:00Z'),now,'Europe/Belgrade','en',false,t),'at 00:30 tomorrow');
 assert.match(presentation.shortTransition(Date.parse('2026-11-30T01:00:00Z'),now,'Europe/Belgrade','en',false,t),/^on Mon.*02:00$/);
});

// Clean reset: only PeakTempo storage keys are used; no pre-rebrand keys are read.
test('PeakTempo writes preferences and reviewed policy to clean PeakTempo keys',()=>{
 const future=structuredClone(bundleModule.bundledPolicy);future.policyVersion='clean-reviewed';future.effectiveAt='2026-11-26T02:30:00.000Z';
 const map=new Map();const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const h=bundleHarness(storage);h.plugin.apply(h.ctx);let tree=h.render();tree.children[1].props.onClick();h.rerender();tree=h.render();
 let dash=tree.children[2].children[0].children[1].props;
 assert.equal(dash.prefs.language,'host');assert.equal(dash.staged,undefined);
 dash.update({...dash.prefs,language:'ja',schedulePatterns:true,updateMode:'manual'});h.rerender();tree=h.render();dash=tree.children[2].children[0].children[1].props;
 assert.equal(JSON.parse(map.get('peaktempo.preferences.v2')).language,'ja');assert.equal(JSON.parse(map.get('peaktempo.preferences.v2')).schedulePatterns,true);
 assert.equal(dash.review(JSON.stringify(future)),'policySaved');h.rerender();tree=h.render();dash=tree.children[2].children[0].children[1].props;
 assert.equal(dash.staged.policyVersion,'clean-reviewed');assert.equal(JSON.parse(map.get('peaktempo.policies.v1'))[0].policyVersion,'clean-reviewed');assert.equal(map.size,2);h.disable();
});
