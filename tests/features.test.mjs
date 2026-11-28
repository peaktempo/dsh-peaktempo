import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import f from '../.build/core/forecast.js';
import c from '../.build/core/cost.js';
import p from '../.build/preferences.js';
import b from '../.build/core/bundled.js';
import t from '../.build/core/time.js';
import l from '../.build/locales.js';
const {bundledPolicy:policy}=b;
const hour=3600000;
const iso=x=>new Date(x).toISOString();
const historical={...policy,effectiveAt:'2026-01-01T00:00:00.000Z',verifiedAt:'2026-01-01T00:00:00.000Z',reviewAfterDays:366};
test('selected civil timezone day boundaries and DST short/long days',()=>{
  assert.equal(iso(f.civilStart('2026-11-26','Asia/Shanghai')),'2026-11-25T16:00:00.000Z');
  assert.equal(iso(f.civilStart('2026-11-26','Europe/Belgrade')),'2026-11-25T23:00:00.000Z');
  for(const [date,hours] of [['2026-03-08',23],['2026-11-01',25]]){
    const [day]=f.forecast(historical,date,'America/New_York',1); assert.equal((day.end-day.start)/hour,hours);
    assert.equal(day.spans.reduce((sum,s)=>sum+s.end-s.start,0),hours*hour);
  }
  assert.throws(()=>f.civilStart('2026-02-30','UTC')); assert.throws(()=>f.civilStart('2026-11-26','Fake/Zone'));
  assert.match(t.formatInstant(Date.parse('2026-11-26T00:00:00Z'),'UTC'),/00:00:00/);
});
test('seven-day forecast covers exact spans and correct weekly off-peak hours',()=>{
  const days=f.forecast(policy,'2026-11-30','UTC'); assert.equal(days.length,7);
  assert.equal(days.reduce((sum,d)=>sum+d.verifiedOffPeakMs,0)/hour,133);
  for(const [i,d] of days.entries()){
    assert.equal(d.spans[0].start,d.start); assert.equal(d.spans.at(-1).end,d.end);
    d.spans.slice(1).forEach((s,j)=>assert.equal(s.start,d.spans[j].end));
    if(i>0)assert.equal(d.start,days[i-1].end);
  }
  const china=f.forecast(policy,'2026-11-27','Asia/Shanghai',1)[0];
  assert.equal(china.verifiedOffPeakMs/hour,17); assert.equal(iso(china.spans.find(s=>s.evaluation.period==='peak').start),'2026-11-27T01:00:00.000Z');
});
test('forecast marks stale, holiday ambiguity and missing coverage without counting unverified time',()=>{
  const [holiday]=f.forecast(historical,'2026-10-01','UTC',1); assert.ok(holiday.spans.some(s=>s.evaluation.reasons.includes('holiday-interpretation-unconfirmed'))); assert.equal(holiday.verifiedOffPeakMs/hour,17);
  const days=f.forecast(policy,'2026-12-30','Asia/Shanghai'); assert.ok(days.some(d=>d.spans.some(s=>s.evaluation.reasons.includes('calendar-out-of-coverage')))); assert.ok(days.every(d=>d.verifiedOffPeakMs===0));
});
test('cost reference, Pro, cache extremes, fractional expected cache and exact tiny prices',()=>{
  assert.deepEqual(c.estimate(policy,'deepseek-flash',{input:500000,output:100000,cacheBp:4000}),{peak:'0.2112',offPeak:'0.1056',difference:'0.1056'});
  assert.deepEqual(c.estimate(policy,'deepseek-v4-pro',{input:500000,output:100000,cacheBp:4000}),{peak:'0.8008',offPeak:'0.4004',difference:'0.4004'});
  assert.deepEqual(c.estimate(policy,'deepseek-v4-flash',{input:1,output:0,cacheBp:10000}),{peak:'0.000000006',offPeak:'0.000000003',difference:'0.000000003'});
  assert.equal(c.estimate(policy,'deepseek-flash',{input:1,output:0,cacheBp:0}).peak,'0.0000003');
  assert.equal(c.estimate(policy,'deepseek-flash',{input:1,output:0,cacheBp:1}).peak,'0.0000002999706');
  assert.equal(c.estimate(policy,'deepseek-flash',{input:0,output:0,cacheBp:5000}).difference,'0');
});
test('cost validation rejects unsafe and invalid inputs and derives savings from policy',()=>{
  for(const w of [{input:-1,output:0,cacheBp:0},{input:1.2,output:0,cacheBp:0},{input:Infinity,output:0,cacheBp:0},{input:c.MAX_TOKENS+1,output:0,cacheBp:0},{input:1,output:0,cacheBp:10001},{input:1,output:0,cacheBp:0.2}])assert.throws(()=>c.estimate(policy,'deepseek-flash',w));
  assert.throws(()=>c.estimate(policy,'not-real',{input:1,output:0,cacheBp:0}));
  const altered=structuredClone(policy); altered.models[0].offPeak.output='0.80';
  assert.deepEqual(c.estimate(altered,'deepseek-flash',{input:0,output:1000000,cacheBp:0}),{peak:'1.2',offPeak:'0.8',difference:'0.4'});
});
test('preferences read display-mode key, validate persisted data, retain edited presets, tolerate denial',()=>{
  const data=new Map([['peaktempo.f01.display-mode.v1','minimal']]); const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const prefs=p.readPreferences(storage); assert.equal(prefs.mode,'minimal');
  prefs.zone='custom';prefs.customZone='America/New_York';prefs.hour12=true;prefs.appearance='dark';prefs.presets[1]={name:'Edited',input:123,output:456,cacheBp:1234};
  p.savePreferences(storage,prefs); assert.deepEqual(p.readPreferences(storage),prefs); assert.equal(p.displayZone(prefs),'America/New_York');
  data.set(p.preferenceKey,JSON.stringify({...prefs,customZone:'fake',appearance:'bad',presets:[null,{name:'bad',input:-1},null]}));
  const recovered=p.readPreferences(storage); assert.equal(recovered.customZone,'UTC');assert.equal(recovered.appearance,'host');assert.equal(recovered.presets[1].input,500000);
  const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');}}; assert.equal(p.readPreferences(denied).mode,'compact');assert.doesNotThrow(()=>p.savePreferences(denied,prefs));
});
test('all ten offline dictionaries have key and placeholder parity and matching metadata',()=>{
  const codes=l.languageOptions.map(([code])=>code);
  assert.equal(codes.length,10);assert.deepEqual(Object.keys(l.dictionaries).sort(),[...codes].sort());
  const keys=Object.keys(l.dictionaries.en).sort();
  for(const code of codes){
    const dict=l.dictionaries[code];assert.deepEqual(Object.keys(dict).sort(),keys);
    for(const key of keys){assert.ok(dict[key].trim(),`${code}: ${key}`);assert.deepEqual(dict[key].match(/\{\w+\}/g)??[],l.dictionaries.en[key].match(/\{\w+\}/g)??[],`${code}: ${key}`);}
    assert.equal(JSON.parse(readFileSync(`locale/${code}.json`,'utf8')).meta.description,dict.description);
    assert.equal(l.languageFor('host',code.toUpperCase()+'-XX'),code);
    assert.equal(l.languageFor(code,'en'),code);
    assert.ok(new Intl.DateTimeFormat(l.intlLocale(code)).format(0));
  }
  assert.equal(l.languageFor('host','xx-XX'),'en');
});


test('schedule pattern and language preferences validate and persist without changing legacy storage',()=>{
 const map=new Map();const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const original=p.readPreferences(storage);assert.equal('palette' in original,false);assert.equal(original.language,'host');assert.equal(original.schedulePatterns,false);
 p.savePreferences(storage,{...original,schedulePatterns:true,language:'zh'});assert.equal(p.readPreferences(storage).schedulePatterns,true);assert.equal(p.readPreferences(storage).language,'zh');
 p.savePreferences(storage,{...original,schedulePatterns:false});assert.equal(p.readPreferences(storage).schedulePatterns,false);
 const {schedulePatterns,...legacy}=original;map.set(p.preferenceKey,JSON.stringify(legacy));assert.equal(p.readPreferences(storage).schedulePatterns,false);
 map.set(p.preferenceKey,JSON.stringify({...original,schedulePatterns:true,zone:'utc',language:'ja'}));const migrated=p.readPreferences(storage);assert.equal(migrated.schedulePatterns,false);assert.equal(migrated.zone,'utc');assert.equal(migrated.language,'ja');
 p.savePreferences(storage,{...migrated,schedulePatterns:true});assert.equal(p.readPreferences(storage).schedulePatterns,true);assert.equal(p.readPreferences(storage).schedulePatterns,true);
 for(const [code] of l.languageOptions){p.savePreferences(storage,{...original,language:code});assert.equal(p.readPreferences(storage).language,code);}
 map.set(p.preferenceKey,JSON.stringify({...original,palette:'pattern',language:'invalid',schedulePatterns:'false'}));assert.equal(p.readPreferences(storage).schedulePatterns,true);assert.equal('palette' in p.readPreferences(storage),false);assert.equal(p.readPreferences(storage).language,'host');
});

// WCAG relative-luminance math for representative surfaces, not native theme certification.
test('verified schedule colors have at least 3:1 contrast against representative surfaces',async()=>{
 const {default:style}=await import('../.build/panel-style.js');
 const css=style.panelCss;
 const luminance=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[0.2126,0.7152,0.0722][i],0);
 const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
 for(const color of ['CF5865','5085C4']){
  assert.ok(css.includes('#'+color));for(const surface of ['FFFFFF','151515'])assert.ok(ratio(color,surface)>=3,`${color} against ${surface}`);
 }
 assert.doesNotMatch(css,/#D55E00|#0072B2|#A52238|#FF8195|#79BAFF/);
 assert.match(css,/data-patterns="true"[^}]+repeating-linear-gradient\(90deg/);
 assert.match(css,/data-tone="unknown"[^}]+repeating-linear-gradient\(135deg/);
 assert.match(css,/@media\(forced-colors:active\)[^\n]+!important/);
});

// A default-theme migration preserves later explicit settings and unrelated data.
test('Automatic default and one-time legacy appearance migration',()=>{
 const data=new Map();const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const original=p.readPreferences(storage);assert.equal(original.appearance,'host');
 data.set(p.preferenceKey,JSON.stringify({...original,appearance:'host',language:'ja',schedulePatternsVersion:1,schedulePatterns:true}));
 const migrated=p.readPreferences(storage);assert.equal(migrated.appearance,'host');assert.equal(migrated.language,'ja');assert.equal(migrated.schedulePatterns,true);
 for(const appearance of ['light','dark']){data.set(p.preferenceKey,JSON.stringify({...original,appearance,appearanceVersion:1}));assert.equal(p.readPreferences(storage).appearance,'host');}
 for(const appearance of ['host','light','dark']){p.savePreferences(storage,{...migrated,appearance});assert.equal(p.readPreferences(storage).appearance,appearance);}
});
