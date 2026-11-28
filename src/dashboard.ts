import { languageOptions } from './locales.js';
import * as React from 'react';
import type { Policy } from './core/policy.js';
import { Planner } from './planner-ui.js';
import { ExtraSettings } from './settings-ui.js';
import { type Evaluation, type Interval } from './core/engine.js';
import { forecast, validZone } from './core/forecast.js';
import { civilDate, formatInstant, formatInterval } from './core/time.js';
import { estimate, validWorkload, type Workload } from './core/cost.js';
import { displayZone, readPreferences, type Preferences, type ZoneMode } from './preferences.js';
import type { Translate } from './host-contract.js';
const h=React.createElement;
const periodKey=(period:Evaluation['period'])=>period==='off-peak'?'offPeak':period;
const tone=(e:Evaluation)=>e.confidence==='verified'?e.period:'unknown';
const describe=(e:Evaluation,t:Translate)=>[t(periodKey(e.period)), ...(e.confidence==='verified'?[]:[t('uncertain'),...e.reasons.map(t)])].join(' · ');
const modelName=(id:string,t:Translate)=>id==='deepseek-flash'?t('flash'):id==='deepseek-v4-pro'?t('pro'):id;
type Props={transition:string; now:number; current:Evaluation; locale:string; t:Translate; prefs:Preferences; update:(p:Preferences)=>void; policy:Policy; policyUntil:number; staged:Policy|undefined; review:(text:string)=>string; resetPolicies:()=>string};
function select(label:string,value:string,options:readonly (readonly [string,string])[],onChange:(v:string)=>void) {
 return h('label',{className:'peaktempo-field'},label,h('select',{value,'aria-label':label,onChange:(e:React.ChangeEvent<HTMLSelectElement>)=>onChange(e.target.value)},options.map(([v,l])=>h('option',{key:v,value:v},l))));
}
function field(label:string,value:string,change:(v:string)=>void,extra:Record<string,unknown>={}) {
 return h('label',{className:'peaktempo-field'},label,h('input',{value,'aria-label':label,onChange:(e:React.ChangeEvent<HTMLInputElement>)=>change(e.target.value),...extra}));
}
function Settings(props:Props & {resetPreferences:()=>void}) {
 const {prefs,update,t}=props;
 const zoneErrorId='peaktempo-zone-error';
 const [zoneDraft,setZoneDraft]=React.useState(prefs.customZone);
 React.useEffect(()=>setZoneDraft(prefs.customZone),[prefs.customZone]);
 return h('section',{className:'peaktempo-section'},h('h3',null,t('preferences')),
  h('div',{className:'peaktempo-grid'},
   select(t('language'),prefs.language,[['host',t('hostLanguage')],...languageOptions],v=>update({...prefs,language:v as Preferences['language']})),
   select(t('timezone'),prefs.zone,['local','utc','beijing','custom'].map(v=>[v,t(v)] as const),v=>update({...prefs,zone:v as ZoneMode})),
   select(t('hourFormat'),String(prefs.hour12),[['false',t('hour24')],['true',t('hour12')]],v=>update({...prefs,hour12:v==='true'})),
   select(t('appearance'),prefs.appearance,['host','light','dark'].map(v=>[v,t(v)] as const),v=>update({...prefs,appearance:v as Preferences['appearance']}))),
  h('label',{className:'peaktempo-check'},h('input',{type:'checkbox',checked:prefs.schedulePatterns,onChange:(e:React.ChangeEvent<HTMLInputElement>)=>update({...prefs,schedulePatterns:e.target.checked})}),t('schedulePatterns')),h('p',{className:'peaktempo-muted'},t('patternsHelp')),
  prefs.zone==='custom'?h('div',{className:'peaktempo-grid'},field(t('zoneName'),zoneDraft,setZoneDraft,{maxLength:100,'aria-invalid':!validZone(zoneDraft),'aria-describedby':!validZone(zoneDraft)?zoneErrorId:undefined}),h('button',{type:'button',disabled:!validZone(zoneDraft),onClick:()=>update({...prefs,customZone:zoneDraft})},t('apply')),!validZone(zoneDraft)?h('small',{id:zoneErrorId},t('invalidZone')):null):null,
  h('p',{className:'peaktempo-muted'},t('description')),h(ExtraSettings,props),h('p',{className:'peaktempo-muted'},t('localStorage')));
}
function Timeline({day,zone,locale,t,hour12,now}:{day:ReturnType<typeof forecast>[number];zone:string;locale:string;t:Translate;hour12:boolean;now:number}) {
 const [selected,setSelected]=React.useState<number|null>(null);
 const range=(s:Interval)=>`${formatInterval(s.start,s.end,zone,locale,hour12)} · ${describe(s.evaluation,t)}`;
 const active=day.spans.find(s=>s.start===selected)??day.spans.find(s=>s.start<=now&&now<s.end)??day.spans[0];
 const length=day.end-day.start;
 const ticks=React.useMemo(()=>{const fmt=new Intl.DateTimeFormat(locale,{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:hour12?'h12':'h23'});return [day.start,day.start+Math.floor(length/2),day.end].map(at=>fmt.format(at));},[day.start,day.end,locale,zone,hour12]);
 return h('div',{className:'peaktempo-day'},
  h('div',{className:'peaktempo-day-head'},h('strong',null,new Intl.DateTimeFormat(locale,{timeZone:'UTC',weekday:'short',month:'short',day:'numeric',year:'numeric'}).format(Date.parse(day.date+'T00:00:00Z'))),h('small',null,`${new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(day.verifiedOffPeakMs/3600000)} ${t('offHours')}`)),
  length>0?h('div',{className:'peaktempo-track',role:'group','aria-label':t('inspect')},day.spans.map(s=>h('button',{key:s.start,type:'button',className:'peaktempo-segment','data-tone':tone(s.evaluation),style:{flexGrow:s.end-s.start},title:range(s),'aria-label':range(s),'aria-pressed':active===s,onFocus:()=>setSelected(s.start),onMouseEnter:()=>setSelected(s.start),onClick:()=>setSelected(s.start)})),now>=day.start&&now<day.end?h('span',{className:'peaktempo-marker',style:{left:`${(now-day.start)/length*100}%`},title:t('now'),'aria-hidden':true}):null):null,
  length>0?h('div',{className:'peaktempo-axis','aria-hidden':true},...ticks.map((tick,i)=>h('span',{key:i},tick))):null,
  active?h('small',{className:'peaktempo-interval'},range(active)):null);
}
function RateTables({current,t,policy}:Props) {
 const row=(model:typeof policy.models[number],period:'peak'|'offPeak')=>h('tr',{key:model.id+period},h('th',{scope:'row'},`${modelName(model.id,t)} · ${t(period)}`),...(['cacheHit','cacheMiss','output'] as const).map(k=>h('td',{key:k},model[period][k])));
 const table=(rows:React.ReactNode[])=>h('table',null,h('caption',null,t('usdUnit')),h('thead',null,h('tr',null,...['model','cacheHit','cacheMiss','output'].map(k=>h('th',{key:k,scope:'col'},t(k))))),h('tbody',null,rows));
 return h('section',{className:'peaktempo-section'},h('h3',null,t('currentRates')),h('p',{className:'peaktempo-muted'},t('activeModel')),
  current.confidence==='verified'&&current.period!=='unknown'?table(policy.models.map(m=>row(m,current.period==='peak'?'peak':'offPeak'))):h('p',null,t('noCurrentRates')),
  h('h3',null,t('rateTable')),table(policy.models.flatMap(m=>[row(m,'peak'),row(m,'offPeak')])));
}
function parseWorkload(input:string,output:string,cache:string):Workload|null {
 if(!/^\d+$/.test(input)||!/^\d+$/.test(output)||!/^\d+(\.\d{1,2})?$/.test(cache))return null;
 const [whole,frac='']=cache.split('.');
 const w={input:Number(input),output:Number(output),cacheBp:Number(whole)*100+Number(frac.padEnd(2,'0'))};
 return validWorkload(w)?w:null;
}
function Calculator(props:Props & {section:Section; navigate:(s:Section)=>void}) {
 const {prefs,update,t,locale,current,policy}=props;
 const [modelChoice,setModel]=React.useState(policy.models[0]!.id);
 const model=policy.models.some(m=>m.id===modelChoice)?modelChoice:policy.models[0]!.id;
 const [input,setInput]=React.useState(String(prefs.presets[1]!.input));
 const [output,setOutput]=React.useState(String(prefs.presets[1]!.output));
 const [cache,setCache]=React.useState(String(prefs.presets[1]!.cacheBp/100));
 const [preset,setPreset]=React.useState(1);
 const nameOf=(i:number)=>prefs.presets[i]!.name||t(`preset${i+1}`);
 const [name,setName]=React.useState(prefs.presets[1]!.name);
 const w=parseWorkload(input,output,cache), result=w?estimate(policy,model,w):null;
 const money=(s:string)=>new Intl.NumberFormat(locale,{style:'currency',currency:'USD',maximumFractionDigits:16}).format(Number(s));
 const cost=(label:string,value:string)=>h('div',{key:label,className:'peaktempo-cost'},h('small',null,label),h('strong',null,money(value)));
 const load=()=>{const p=prefs.presets[preset]!;setInput(String(p.input));setOutput(String(p.output));setCache(String(p.cacheBp/100));setName(p.name);};
 return h(React.Fragment,null,h('section',{id:sectionIds.calculator,className:'peaktempo-section',hidden:props.section!=='calculator'},h('h3',null,t('calculator')),
  h('div',{className:'peaktempo-grid'},select(t('model'),model,policy.models.map(m=>[m.id,modelName(m.id,t)] as const),setModel),field(t('inputTokens'),input,setInput,{inputMode:'numeric',maxLength:13}),field(t('outputTokens'),output,setOutput,{inputMode:'numeric',maxLength:13}),field(t('cacheRatio'),cache,setCache,{inputMode:'decimal',maxLength:6})),
  result?h(React.Fragment,null,h('div',{className:'peaktempo-grid'},cost(t('peakCost'),result.peak),cost(t('offCost'),result.offPeak),cost(t('savings'),result.difference)),current.confidence==='verified'&&current.period!=='unknown'?h('div',{className:'peaktempo-grid'},cost(t('currentPeriodEstimate'),current.period==='peak'?result.peak:result.offPeak),current.period==='peak'?cost(t('singlePeriodWait'),result.offPeak):h('small',null,t('alreadyOff'))):h('p',null,t('noComparison'))):h('p',{role:'status'},t('invalidWorkload')),
  h('p',{className:'peaktempo-muted'},t('estimate')),
  h('div',{className:'peaktempo-grid'},select(t('preset'),String(preset),prefs.presets.map((_,i)=>[String(i),nameOf(i)] as const),v=>{setPreset(Number(v));setName(prefs.presets[Number(v)]!.name);}),h('button',{type:'button',onClick:load},t('load')),field(t('presetName'),name,setName,{maxLength:40,placeholder:nameOf(preset)}),h('button',{type:'button',disabled:!w,onClick:()=>{if(w)update({...prefs,presets:prefs.presets.map((p,i)=>i===preset?{...w,name:name.trim()}:p)});}},t('savePreset'))),h('button',{type:'button',onClick:()=>props.navigate('planner')},t('plannerNav'))),
  h('div',{id:sectionIds.planner,hidden:props.section!=='planner'},h('p',{className:'peaktempo-muted'},t('workloadFromCalculator'),': ',w?`${modelName(model,t)} · ${t('inputTokens')}: ${input} · ${t('outputTokens')}: ${output} · ${t('cacheRatio')}: ${cache}%`:t('invalidSharedWorkload')),h('button',{type:'button',onClick:()=>props.navigate('calculator')},t('backToCalculator')),h(Planner,{...props,model,workload:w})));
}
const sections=['overview','rates','forecast','calculator','planner','preferences'] as const;
type Section=typeof sections[number];
const sectionIds:Record<Section,string>={overview:'peaktempo-section-overview',rates:'peaktempo-section-rates',forecast:'peaktempo-section-forecast',calculator:'peaktempo-section-calculator',planner:'peaktempo-section-planner',preferences:'peaktempo-section-preferences'};
const navPaths:Record<Section,string>={overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',rates:'M3 5h18v14H3z M3 10h18 M3 15h18 M10 5v14',forecast:'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M7 14h2 M12 14h2 M17 14h2',calculator:'M5 3h14v18H5z M8 7h8 M8 12h2 M14 12h2 M8 16h2 M14 16h2',planner:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l4 2',preferences:'M4 6h16 M4 12h16 M4 18h16 M9 4v4 M15 10v4 M8 16v4'};
const sectionLabels:Record<Section,string>={overview:'overview',rates:'rates',forecast:'forecastNav',calculator:'calculatorNav',planner:'plannerNav',preferences:'preferencesNav'};
export function Dashboard(props:Props) {
 const [section,setSection]=React.useState<Section>('overview');
 const [resetRevision,setResetRevision]=React.useState(0);
 const content=React.useRef<HTMLDivElement>(null), previousSection=React.useRef(section);
 React.useEffect(()=>{if(previousSection.current!==section){previousSection.current=section;if(content.current)content.current.scrollTop=0;content.current?.focus({preventScroll:true});}},[section]);
 const {now,current,locale,t,prefs,policy,policyUntil}=props, zone=displayZone(prefs), date=civilDate(now,zone);
 const days=React.useMemo(()=>forecast(policy,date,zone,7,policyUntil),[policy,date,zone,policyUntil]);
 const clocks=[['local',Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'],['utc','UTC'],['beijing','Asia/Shanghai']];
 if(prefs.zone==='custom')clocks.push(['custom',zone]);
 const dayProps={zone,locale,t,hour12:prefs.hour12,now};
 return h('div',{className:'peaktempo-layout'},h('nav',{className:'peaktempo-nav','aria-label':t('sectionNav')},sections.map(s=>h('button',{key:s,type:'button','aria-pressed':section===s,'aria-controls':sectionIds[s],onClick:()=>setSection(s)},h('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:navPaths[s]})),t(sectionLabels[s])))),h('div',{className:'peaktempo-content',ref:content,tabIndex:-1,role:'region','aria-label':t(sectionLabels[section])},h('div',{id:sectionIds.overview,hidden:section!=='overview'},
  h('p',{className:'peaktempo-muted'},props.transition),h('p',{className:'peaktempo-reference'},t('reference'),' · ',describe(current,t)),h('p',{className:'peaktempo-muted'},t('billing')),
  h('section',{className:'peaktempo-section'},h('h3',null,t('clocks')),h('div',{className:'peaktempo-clocks'},clocks.map(([label,z])=>h('div',{className:'peaktempo-clock',key:label},h('small',{title:z},t(label!)),h('strong',{title:formatInstant(now,z!,locale,prefs.hour12)},new Intl.DateTimeFormat(locale,{timeZone:z!,hour:'2-digit',minute:'2-digit',hourCycle:prefs.hour12?'h12':'h23'}).format(now)),h('small',null,civilDate(now,z!)))))),
  h('section',{className:'peaktempo-section'},h('h3',null,t('today'),' · ',zone),h(Timeline,{...dayProps,day:days[0]!}),h('div',{className:'peaktempo-legend'},...(['off-peak','peak','unknown'] as const).map(p=>h('span',{key:p},h('i',{'data-tone':p}),t(p==='unknown'?'uncertain':periodKey(p))))),h('p',{className:'peaktempo-muted'},t('scheduleReference'))),
  h('footer',{className:'peaktempo-section peaktempo-muted'},h('div',null,t('policyVersion'),': ',policy.policyVersion),h('div',null,t('verified'),': ',policy.verifiedAt.slice(0,10)),h('div',null,t('coverage'),': ',policy.calendar.coverage?.from,' – ',policy.calendar.coverage?.until,' (',policy.calendar.timezone,')'),h('div',null,t('verificationAge'),': ',Math.max(0,Math.floor((now-Date.parse(policy.verifiedAt))/86400000)),' ',t('days'),' · ',t(current.freshness==='stale'?'policy-stale':current.freshness==='not-yet-verified'?'policy-not-yet-verified':'policyCurrent')),props.staged?h('div',null,t('stagedPolicy'),': ',props.staged.policyVersion,' · ',formatInstant(Date.parse(props.staged.effectiveAt),zone,locale,prefs.hour12)):null,policy.calendar.interpretation==='provisional'?h('p',null,t('provisionalCalendar')):null,h('a',{href:policy.sources[0],target:'_blank',rel:'noopener noreferrer'},t('source')), ' · ',h('a',{href:policy.calendar.sources[0],target:'_blank',rel:'noopener noreferrer'},t('calendarSource')))),
  h('div',{id:sectionIds.rates,hidden:section!=='rates'},section==='rates'?h(RateTables,props):null),
  h('div',{id:sectionIds.forecast,hidden:section!=='forecast'},section==='forecast'?h('section',{className:'peaktempo-section'},h('h3',null,t('forecast')),days.map(day=>h(Timeline,{...dayProps,key:day.date,day}))):null),
  h(Calculator,{...props,key:resetRevision,section,navigate:setSection}),
  h('div',{id:sectionIds.preferences,hidden:section!=='preferences'},h(Settings,{...props,resetPreferences:()=>{props.update(readPreferences(null));setResetRevision(n=>n+1);}}))));
}
