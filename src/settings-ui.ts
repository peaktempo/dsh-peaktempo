import * as React from 'react';
import { readPreferences, type Preferences } from './preferences.js';
import { notificationPermission, requestReminderPermission, type ReminderSettings } from './notifications.js';
import { validPlanMinutes } from './core/planner.js';
import type { Translate } from './host-contract.js';
import type { Policy } from './core/policy.js';
const h=React.createElement;
interface Props {prefs:Preferences;update:(p:Preferences)=>void;t:Translate;review:(text:string)=>string;resetPolicies:()=>string;resetPreferences:()=>void;staged:Policy|undefined;policy:Policy;}
export function ExtraSettings({prefs,update,t,review,resetPolicies,resetPreferences,staged,policy}:Props){
 const [permission,setPermission]=React.useState(notificationPermission());
 const [text,setText]=React.useState(''),[status,setStatus]=React.useState('');
 const [duration,setDuration]=React.useState(String(prefs.durationMinutes)),[margin,setMargin]=React.useState(String(prefs.marginMinutes)),[stale,setStale]=React.useState(String(prefs.staleDays));
 const [reset,setReset]=React.useState(false),[resetPolicy,setResetPolicy]=React.useState(false);
 const [pending,setPending]=React.useState(false);
 const mounted=React.useRef(true);React.useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const r=prefs.reminders;
 const setReminder=(patch:Partial<ReminderSettings>)=>update({...prefs,reminders:{...r,...patch}});
 const valid=duration!==''&&margin!==''&&stale!==''&&validPlanMinutes(Number(duration),1)&&validPlanMinutes(Number(margin))&&Number.isInteger(Number(stale))&&Number(stale)>=1&&Number(stale)<=366;
 const input=(label:string,value:string,set:(v:string)=>void,extra:Record<string,unknown>={})=>h('label',{className:'peaktempo-field'},t(label),h('input',{value,'aria-label':t(label),onChange:(e:React.ChangeEvent<HTMLInputElement>)=>set(e.target.value),...extra}));
 const check=(k:'enabled'|'start'|'end'|'lead'|'quiet',label:string)=>h('label',{className:'peaktempo-check'},h('input',{type:'checkbox',checked:r[k],onChange:(e:React.ChangeEvent<HTMLInputElement>)=>setReminder({[k]:e.target.checked})}),t(label));
 return h(React.Fragment,null,
 h('h3',null,t('plannerDefaults')),h('div',{className:'peaktempo-grid'},input('duration',duration,setDuration,{type:'number',min:1,max:10080}),input('margin',margin,setMargin,{type:'number',min:0,max:10080}),input('staleDays',stale,setStale,{type:'number',min:1,max:366}),h('button',{type:'button',disabled:!valid,onClick:()=>update({...prefs,durationMinutes:Number(duration),marginMinutes:Number(margin),staleDays:Number(stale)})},t('apply'))),h('p',{className:'peaktempo-muted'},t('staleLimit')),
 h('h3',null,t('policyUpdates')),h('label',{className:'peaktempo-field'},t('updateMode'),h('select',{'aria-label':t('updateMode'),value:prefs.updateMode,onChange:(e:React.ChangeEvent<HTMLSelectElement>)=>{update({...prefs,updateMode:e.target.value==='manual'?'manual':'offline'});setStatus('');}},h('option',{value:'offline'},t('offline')),h('option',{value:'manual'},t('manual')),h('option',{value:'automatic',disabled:true},t('automatic')))),h('p',{className:'peaktempo-muted'},t('updateLimit')),h('p',null,t('policyVersion'),': ',policy.policyVersion,staged?' · '+t('stagedPolicy')+': '+staged.policyVersion:''),
 prefs.updateMode==='manual'?h(React.Fragment,null,h('label',{className:'peaktempo-field'},t('policyJson'),h('textarea',{'aria-label':t('policyJson'),value:text,rows:5,maxLength:256000,onChange:(e:React.ChangeEvent<HTMLTextAreaElement>)=>setText(e.target.value)})),h('button',{type:'button',disabled:!text.trim(),onClick:()=>{const result=review(text);setStatus(result);if(result==='policySaved'||result==='policyMemory')setText('');}},t('reviewPolicy'))):null,
 h('div',{className:'peaktempo-grid'},h('button',{type:'button',onClick:()=>{if(resetPolicy){setStatus(resetPolicies());setResetPolicy(false);}else setResetPolicy(true);}},t(resetPolicy?'confirmPolicyReset':'resetPolicies')),resetPolicy?h('button',{type:'button',onClick:()=>setResetPolicy(false)},t('cancel')):null),status?h('p',{role:'status'},t(status)):null,
 h('h3',null,t('notifications')),h('p',{className:'peaktempo-muted'},t('notificationLimit')),h('p',null,t('permission'),': ',t('permission-'+permission)),h('button',{type:'button',disabled:pending||permission==='unsupported'||permission==='granted',onClick:()=>{setPending(true);void requestReminderPermission().then(p=>{if(mounted.current){setPermission(p);setPending(false);}});}},t('requestPermission')),h('div',{className:'peaktempo-checks'},check('enabled','enableReminders'),check('start','notifyStart'),check('end','notifyEnd'),check('lead','notifyLead'),check('quiet','quietHours')),
 h('div',{className:'peaktempo-grid'},h('label',{className:'peaktempo-field'},t('leadMinutes'),h('select',{'aria-label':t('leadMinutes'),value:String(r.leadMinutes),onChange:(e:React.ChangeEvent<HTMLSelectElement>)=>setReminder({leadMinutes:Number(e.target.value)})},Array.from({length:120},(_,i)=>h('option',{key:i+1,value:String(i+1)},String(i+1))))),input('quietFrom',r.quietFrom,v=>{if(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v))setReminder({quietFrom:v});},{type:'time'}),input('quietTo',r.quietTo,v=>{if(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v))setReminder({quietTo:v});},{type:'time'})),
 h('div',{className:'peaktempo-grid'},h('button',{type:'button',onClick:()=>{if(reset){const d=readPreferences(null);resetPreferences();setDuration(String(d.durationMinutes));setMargin(String(d.marginMinutes));setStale(String(d.staleDays));setReset(false);}else setReset(true);}},t(reset?'confirmReset':'resetSettings')),reset?h('button',{type:'button',onClick:()=>setReset(false)},t('cancel')):null));
}
