import { validatePolicy } from './policy.js';

// Independently transcribed facts, not scraped/executable remote data.
const ranges = [
  // 2026
  ['2026-01-01','2026-01-03'],
  ['2026-02-15','2026-02-23'],
  ['2026-04-04','2026-04-06'],
  ['2026-05-01','2026-05-05'],
  ['2026-06-19','2026-06-21'],
  ['2026-09-25','2026-09-27'],
  ['2026-10-01','2026-10-07'],
  // 2027
  ['2027-01-01','2027-01-03'],
  ['2027-02-05','2027-02-13'],
  ['2027-04-03','2027-04-05'],
  ['2027-05-01','2027-05-05'],
  ['2027-06-09','2027-06-09'],
  ['2027-09-15','2027-09-15'],
  ['2027-10-01','2027-10-07'],
];
const holidays = ranges.flatMap(([first, last]) => {
  const result: string[] = [];
  for (let day = Date.parse(`${first}T00:00:00Z`); day <= Date.parse(`${last}T00:00:00Z`); day += 86400000) result.push(new Date(day).toISOString().slice(0, 10));
  return result;
});
export const bundledPolicy = validatePolicy({
  schemaVersion: 1, policyVersion: 'deepseek-2026-11-26.2',
  // Conservative local activation date; not a claim about historical rates.
  effectiveAt: '2026-11-26T00:00:00.000Z', verifiedAt: '2026-11-26T00:00:00.000Z', reviewAfterDays: 30,
  sources: ['https://api-docs.deepseek.com/quick_start/pricing/'], currency: 'USD',
  schedule: { timezone: 'UTC', weekdays: [1,2,3,4,5], peakMinutes: [[60,240],[360,600]] },
  calendar: {
    version: 'CN-StateCouncil-2026-2027', jurisdiction: 'CN', timezone: 'Asia/Shanghai', interpretation: 'provisional',
    coverage: { from: '2026-01-01', until: '2028-01-01' }, holidayDates: holidays,
    makeUpWorkDates: ['2026-01-04','2026-02-14','2026-02-28','2026-05-09','2026-09-20','2026-10-10','2027-01-31','2027-02-14','2027-05-08','2027-09-26','2027-10-09'],
    sources: ['https://www.gov.cn/zhengce/zhengceku/202511/content_7047091.htm', 'https://www.beijing.gov.cn/zhengce/zhengcefagui/202511/t20251104_4258873.html', 'https://www.dxh.gov.cn/ZWGK/zc_zwgk/ZFWJ/TZGG/202611/t20261106_2875104.shtml', 'https://english.www.gov.cn/policies/latestreleases/202611/06/content_WS6aed74dcc6d00ca5f9a0e22e.html'],
  },
  models: [
    { id: 'deepseek-flash', aliases: ['deepseek-v4-flash','deepseek-v4-flash-vision-exp'],
      peak: { cacheHit: '0.006', cacheMiss: '0.30', output: '1.20' }, offPeak: { cacheHit: '0.003', cacheMiss: '0.15', output: '0.60' } },
    { id: 'deepseek-v4-pro', aliases: [],
      peak: { cacheHit: '0.044', cacheMiss: '1.32', output: '3.96' }, offPeak: { cacheHit: '0.022', cacheMiss: '0.66', output: '1.98' } },
  ],
});
