import { isLocale, type LocaleCode } from './locales.js';
import { reminderDefaults, type ReminderSettings } from './notifications.js';
import { validPlanMinutes } from './core/planner.js';
import { validZone } from './core/forecast.js';
import { validWorkload, type Workload } from './core/cost.js';
import { readMode, type DisplayMode } from './presentation.js';
export type ZoneMode='local'|'utc'|'beijing'|'custom';
export interface Preset extends Workload { name:string }
export type Language='host'|LocaleCode;
export interface Preferences { schedulePatterns:boolean; language:Language; mode:DisplayMode; zone:ZoneMode; customZone:string; hour12:boolean; appearance:'host'|'light'|'dark'; presets:Preset[]; durationMinutes:number; marginMinutes:number; updateMode:'offline'|'manual'; staleDays:number; reminders:ReminderSettings }
export const preferenceKey='peaktempo.preferences.v2';
export const defaults:Preferences={schedulePatterns:false,language:'host',mode:'compact',zone:'local',customZone:'UTC',hour12:false,appearance:'host',durationMinutes:60,marginMinutes:10,updateMode:'offline',staleDays:30,reminders:{...reminderDefaults},presets:[{name:'',input:10000,output:2000,cacheBp:0},{name:'',input:500000,output:100000,cacheBp:4000},{name:'',input:2000000,output:500000,cacheBp:5000}]};
export function readPreferences(storage:Pick<Storage,'getItem'>|null):Preferences {
  const d={...defaults,mode:readMode(storage),presets:defaults.presets.map(p=>({...p})),reminders:{...reminderDefaults}};
  try {
    const raw=JSON.parse(storage?.getItem(preferenceKey)??'null');
    if (!raw || typeof raw!=='object') return d;
    // Legacy "pattern" palette always forced stripes; preserve that cue after the palette chooser was removed.
    if (raw.palette==='pattern') d.schedulePatterns=true;
    // Older revisions defaulted to stripes without explicit opt-in. Reset legacy patterns once; subsequent saves preserve the user's choice.
    else if (raw.schedulePatternsVersion===1 && typeof raw.schedulePatterns==='boolean') d.schedulePatterns=raw.schedulePatterns;
    if (raw.language==='host'||isLocale(raw.language)) d.language=raw.language;
    if (['compact','minimal','detailed'].includes(raw.mode)) d.mode=raw.mode;
    if (['local','utc','beijing','custom'].includes(raw.zone)) d.zone=raw.zone;
    if (typeof raw.customZone==='string'&&validZone(raw.customZone)) d.customZone=raw.customZone;
    if (typeof raw.hour12==='boolean') d.hour12=raw.hour12;
    // Reset all pre-v2 appearance settings to Automatic; subsequent explicit choices persist.
    if (raw.appearanceVersion===2&&['host','light','dark'].includes(raw.appearance)) d.appearance=raw.appearance;
    if (Array.isArray(raw.presets)&&raw.presets.length===3) d.presets=d.presets.map((p,i)=>{
      const x=raw.presets[i]; return x&&typeof x.name==='string'&&x.name.length<=40&&validWorkload(x)?{name:x.name,input:x.input,output:x.output,cacheBp:x.cacheBp}:p;
    });
    if(validPlanMinutes(raw.durationMinutes,1))d.durationMinutes=raw.durationMinutes;
    if(validPlanMinutes(raw.marginMinutes))d.marginMinutes=raw.marginMinutes;
    if(raw.updateMode==='manual'||raw.updateMode==='offline')d.updateMode=raw.updateMode;
    if(Number.isInteger(raw.staleDays)&&raw.staleDays>=1&&raw.staleDays<=366)d.staleDays=raw.staleDays;
    const r=raw.reminders;
    if(r&&typeof r==='object'){
      for(const k of ['enabled','start','end','lead','quiet'] as const)if(typeof r[k]==='boolean')d.reminders[k]=r[k];
      if(Number.isInteger(r.leadMinutes)&&r.leadMinutes>=1&&r.leadMinutes<=120)d.reminders.leadMinutes=r.leadMinutes;
      for(const k of ['quietFrom','quietTo'] as const)if(typeof r[k]==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(r[k]))d.reminders[k]=r[k];
    }
  } catch { /* malformed/denied local storage falls back safely */ }
  return d;
}
export function savePreferences(storage:Pick<Storage,'setItem'>|null,value:Preferences):void { try { storage?.setItem(preferenceKey,JSON.stringify({...value,schedulePatternsVersion:1,appearanceVersion:2})); } catch {} }
export function displayZone(p:Preferences):string { return p.zone==='utc'?'UTC':p.zone==='beijing'?'Asia/Shanghai':p.zone==='custom'?p.customZone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'; }
