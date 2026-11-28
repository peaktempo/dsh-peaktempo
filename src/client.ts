import * as React from 'react';
import { createClock, browserClockEnvironment } from './clock.js';
import { decodeHistory, policyKey, importPolicy, policyView, readHistory, resetHistory, saveHistory } from './core/policy-service.js';
import { browserReminderDelivery, createReminderScheduler } from './notifications.js';
import { evaluate, nextTransition } from './core/engine.js';
import { forecast } from './core/forecast.js';
import { formatInstant, civilDate } from './core/time.js';
import { dictionaries, languageFor, wordsFor, intlLocale } from './locales.js';
import { discountPercent, shortTransition } from './presentation.js';
import { Dashboard } from './dashboard.js';
import { panelCss } from './panel-style.js';
import { displayZone, preferenceKey, readPreferences, savePreferences, type Preferences } from './preferences.js';
import type { ClientContext, HeaderProps } from './host-contract.js';

export const inject = ['slots', 'locale'];
const namespace = 'peaktempo';
const slot = 'conversation.session.header.utilities';
const h = React.createElement;
const css = `.peaktempo-chip{display:inline-flex;align-items:center;min-width:0;max-width:12rem;box-sizing:border-box;gap:4px;padding:2px 6px;min-height:24px;border:1px solid var(--dsw-alias-border-l1,GrayText);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary,CanvasText);font:inherit;font-size:10px;line-height:1.5;cursor:pointer;white-space:nowrap;touch-action:manipulation;-webkit-app-region:no-drag}.peaktempo-chip:focus-visible{outline:2px solid currentColor;outline-offset:2px}.peaktempo-label{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis}.peaktempo-mini{display:flex;position:relative;flex:0 1 68px;width:68px;min-width:42px;height:7px;isolation:isolate}.peaktempo-mini>i{display:block;flex-basis:0;min-width:0}.peaktempo-mini>i:first-child{border-radius:3px 0 0 3px}.peaktempo-mini>i:last-of-type{border-radius:0 3px 3px 0}.peaktempo-mini .peaktempo-marker{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--pt-marker,CanvasText);box-shadow:none;pointer-events:none;z-index:3}.peaktempo-chip[data-patterns="true"] .peaktempo-marker{background:CanvasText;box-shadow:0 0 0 1px Canvas}@media(max-width:700px){.peaktempo-chip{max-width:10rem}.peaktempo-mini{flex-basis:68px;width:68px}}`;

function storage(): Storage | null { try { return window.localStorage; } catch { return null; } }

export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(namespace, {en:dictionaries.en,zh:dictionaries.zh}), 'peaktempo: locale');
  // Resources are created only during activation, never in the loader factory.
  let clock: ReturnType<typeof createClock>;
  // One shared preference snapshot per activation; storage is PeakTempo-only.
  let prefs = readPreferences(storage());
  let history = readHistory(storage(),Date.now());
  const delivery=browserReminderDelivery(storage,event=>{
    const lang=languageFor(prefs.language,ctx.locale.getSnapshot().active);
    const words=dictionaries[lang] as Record<string,string>;
    return `${words[event.kind==='lead'?'reminderLead':event.kind==='start'?'reminderStart':'reminderEnd']} · ${words[event.to==='peak'?'peak':'offPeak']} · ${formatInstant(event.transition,displayZone(prefs),intlLocale(lang),prefs.hour12)} · ${words.reference}`;
  });
  const scheduler=createReminderScheduler(delivery.deliver,delivery.cancel);
  let reminderPolicy='';
  const tick=()=>{const now=clock.getSnapshot(),view=policyView(history,now,prefs.staleDays);
    const key=JSON.stringify([view.active.policyVersion,view.until,view.policy.reviewAfterDays,displayZone(prefs)]);
    if(key!==reminderPolicy){delivery.cancel();scheduler.reset();reminderPolicy=key;}
    scheduler.tick(now,view.policy,view.until,prefs.reminders,displayZone(prefs));};
  ctx.effect(()=>{clock=createClock(browserClockEnvironment());const off=clock.subscribe(tick);const dispose=()=>{off();scheduler.dispose();delivery.dispose();clock.dispose();};try{tick();}catch(error){dispose();throw error;}return dispose;},'peaktempo: shared clock and reminders');
  const preferenceListeners = new Set<() => void>();
  const subscribePreferences = (listener: () => void) => { preferenceListeners.add(listener); return () => { preferenceListeners.delete(listener); }; };
  const getPreferences = () => prefs;
  const emit=()=>{for(const listener of [...preferenceListeners])listener();};
  const update = (value: Preferences) => { prefs = value; savePreferences(storage(),value); delivery.cancel();scheduler.reset();tick();emit(); };
  const review=(text:string)=>{if(prefs.updateMode!=='manual')return 'policyManualRequired';const result=importPolicy(history,text,clock.getSnapshot());if(result.error)return result.error;
    const persisted=saveHistory(storage(),result.history);history=result.history;delivery.cancel();scheduler.reset();tick();prefs={...prefs};emit();return persisted?'policySaved':'policyMemory';};
  const resetPolicies=()=>{history=resetHistory();const persisted=saveHistory(storage(),history);delivery.cancel();scheduler.reset();tick();prefs={...prefs};emit();return persisted?'policyResetDone':'policyMemory';};
  ctx.effect(() => {
    const sync=(event:StorageEvent)=>{
      if(event.key!==preferenceKey&&event.key!==policyKey&&event.key!==null)return;
      // Only PeakTempo local-storage changes are relevant (not host config or sessionStorage).
      const local=storage();if(!local||event.storageArea!==local)return;
      if(event.key===policyKey||event.key===null){
        const incoming=decodeHistory(event.key===null?null:event.newValue,clock.getSnapshot());
        // Empty history is the explicit bundled reset. Invalid or conflicting histories never replace known-good data.
        if(incoming&&(incoming.length===1||history.every((p,i)=>JSON.stringify(p)===JSON.stringify(incoming[i]))))history=incoming;
      }
      prefs=readPreferences(local);delivery.cancel();scheduler.reset();tick();emit();
    };
    window.addEventListener('storage',sync);
    return()=>{window.removeEventListener('storage',sync);preferenceListeners.clear();};
  }, 'peaktempo: preferences');
  function Chip({ t: hostT }: HeaderProps) {
    const now = React.useSyncExternalStore(clock.subscribe, clock.getSnapshot, clock.getSnapshot);
    const prefs = React.useSyncExternalStore(subscribePreferences,getPreferences,getPreferences);
    const lang=languageFor(prefs.language,ctx.locale.getSnapshot().active);
    const t=prefs.language==='host'&&(lang==='en'||lang==='zh')&&ctx.locale.getSnapshot().active===lang?hostT:(key:string)=>wordsFor(lang,key);
    const [open,setOpen] = React.useState(false);
    const trigger = React.useRef<HTMLButtonElement>(null);
    const panel = React.useRef<HTMLDivElement>(null);
    const closeButton = React.useRef<HTMLButtonElement>(null);
    const id = React.useId();
    const close = () => { setOpen(false); trigger.current?.focus(); };
    React.useEffect(() => {
      if(!open || !panel.current || !trigger.current)return;
      const el = panel.current, anchor=trigger.current;
      const native = typeof el.showPopover==='function' && typeof el.hidePopover==='function';
      const position=()=>{
        const rect=anchor.getBoundingClientRect();
        const width=Math.min(440,window.innerWidth-24);
        el.style.left=`${Math.max(12,Math.min(rect.right-width,window.innerWidth-width-12))}px`;
        const below=window.innerHeight-rect.bottom-12;
        const above=rect.top-12;
        if(below>=Math.min(365,window.innerHeight-24)){el.style.top=`${rect.bottom+4}px`;el.style.bottom='auto';el.style.maxHeight=`min(420px, ${Math.max(0,below-4)}px)`;}
        else if(above>=365){el.style.top='auto';el.style.bottom=`${window.innerHeight-rect.top+4}px`;el.style.maxHeight=`min(420px, ${above-4}px)`;}
        else {el.style.top='12px';el.style.bottom='auto';el.style.maxHeight='min(420px, calc(100vh - 24px))';}
      };
      const toggle=()=>{if(!el.matches(':popover-open'))setOpen(false);};
      const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!el.contains(event.target)&&!anchor.contains(event.target))setOpen(false);};
      position();
      if(native){el.addEventListener('toggle',toggle);if(!el.matches(':popover-open'))el.showPopover();}
      else document.addEventListener('pointerdown',outside);
      window.addEventListener('resize',position);
      closeButton.current?.focus();
      return ()=>{window.removeEventListener('resize',position);if(native){el.removeEventListener('toggle',toggle);if(el.matches(':popover-open'))el.hidePopover();}else document.removeEventListener('pointerdown',outside);};
    },[open]);
    // Unknown route is intentional: header props do not establish provider billing.
    const view=policyView(history,now,prefs.staleDays);
    const policy=React.useMemo(()=>view.policy,[view.active,prefs.staleDays]);
    const current = evaluate(policy, now, { kind: 'unknown' });
    const next = React.useMemo(() => {const n=nextTransition(policy,now);return n&&n.at<view.until?n:null;}, [policy,view.until,current.period,current.confidence,Math.floor(now/60000)]);
    const period = t(current.period === 'off-peak' ? 'offPeak' : current.period);
    const uncertain = current.confidence !== 'verified';
    const percent = discountPercent(policy);
    const stagedAt=view.next&&view.until<=now+14*86400000?view.until:null;
    const locale = intlLocale(lang);
    const zone=displayZone(prefs), date=civilDate(now,zone);
    const day=React.useMemo(()=>forecast(policy,date,zone,1,view.until)[0]!,[policy,date,zone,view.until]);
    const transition = next ? `${t(next.confidence === 'verified' ? 'to' : 'provisionalTransition')}: ${t(next.to === 'off-peak' ? 'offPeak' : next.to)} ${shortTransition(next.at,now,zone,locale,prefs.hour12,t)}` : stagedAt!==null?`${t('stagedPolicy')}: ${formatInstant(stagedAt,zone,locale,prefs.hour12)}`:t('noTransition');
    const reduction=!uncertain&&percent!==null&&percent>0?t('lowerRates').replace('{percent}',new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(percent)):t('noUniformDiscount');
    const detail=[transition,reduction,`${t('reference')} · ${t('billing')}`,uncertain?`${t('unverified')} (${current.reasons.map(reason=>t(reason)).join(', ')})`:null].filter(Boolean).join('\n');
    const mini=h('span',{className:'peaktempo-mini','aria-hidden':true},day.spans.map(s=>h('i',{key:s.start,'data-tone':s.evaluation.confidence==='verified'?s.evaluation.period:'unknown',style:{flexGrow:s.end-s.start}})),day.end>day.start?h('span',{className:'peaktempo-marker',style:{left:`${Math.max(0,Math.min(100,(now-day.start)/(day.end-day.start)*100))}%`}}):null);
    return h(React.Fragment, null, h('style', null, css + panelCss), h('button', {
      type: 'button', lang:locale, className: 'peaktempo-chip', title: detail, 'aria-label': `${uncertain?t('uncertain'):period}. ${detail}`, ref:trigger, 'aria-haspopup':'dialog', 'aria-expanded':open, 'aria-controls':id,
      // Reference-only/unknown applicability stays neutral; no personal discount claim.
      'data-tone': current.applicability === 'official-api' && !uncertain ? current.period : 'unknown', 'data-palette':'enterprise','data-patterns':String(prefs.schedulePatterns), 'data-appearance':'host',
      onClick: () => setOpen(value=>!value),
    }, mini,h('span',{className:'peaktempo-label'},uncertain?t('uncertain'):period)),
    h('div',{id,ref:panel,lang:locale,popover:'auto',role:'dialog','aria-label':t('dashboard'),'data-open':String(open),'data-appearance':prefs.appearance,'data-palette':'enterprise','data-patterns':String(prefs.schedulePatterns),className:'peaktempo-panel',onKeyDown:(event:React.KeyboardEvent<HTMLDivElement>)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}}},
      open?h(React.Fragment,null,h('div',{className:'peaktempo-heading'},h('h2',null,'PeakTempo · ',t('dashboard')),h('button',{type:'button',className:'peaktempo-close',ref:closeButton,onClick:close,title:t('close'),'aria-label':t('close')},h('svg',{viewBox:'0 0 16 16',width:14,height:14,fill:'none',stroke:'currentColor',strokeWidth:1.5,strokeLinecap:'round','aria-hidden':true},h('path',{d:'M4 4l8 8M12 4l-8 8'})))),h(Dashboard,{transition,now,current,locale,t,prefs,update,policy,policyUntil:view.until,staged:view.next,review,resetPolicies})):null));
  }
  // Native owner/context lifetimes dispose and recreate the registration.
  ctx.slots.inject(slot, () => ctx.slots.register({ name: slot, id: 'peaktempo', order: 25, locale: namespace }, Chip));
}
