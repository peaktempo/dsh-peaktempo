import { validatePolicy } from './policy.js';

// Independently transcribed facts, not scraped/executable remote data.
const ranges = [['01-01','01-03'], ['02-15','02-23'], ['04-04','04-06'], ['05-01','05-05'], ['06-19','06-21'], ['09-25','09-27'], ['10-01','10-07']];
const holidays = ranges.flatMap(([first, last]) => {
  const result: string[] = [];
  for (let day = Date.parse(`2026-${first}T00:00:00Z`); day <= Date.parse(`2026-${last}T00:00:00Z`); day += 86400000) result.push(new Date(day).toISOString().slice(0, 10));
  return result;
});
export const bundledPolicy = validatePolicy({
  schemaVersion: 1, policyVersion: 'deepseek-2026-11-26.1',
  // Conservative local activation date; not a claim about historical rates.
  effectiveAt: '2026-11-26T00:00:00.000Z', verifiedAt: '2026-11-26T00:00:00.000Z', reviewAfterDays: 30,
  sources: ['https://api-docs.deepseek.com/quick_start/pricing/'], currency: 'USD',
  schedule: { timezone: 'UTC', weekdays: [1,2,3,4,5], peakMinutes: [[60,240],[360,600]] },
  calendar: {
    version: 'CN-StateCouncil-2025-7-2026', jurisdiction: 'CN', timezone: 'Asia/Shanghai', interpretation: 'provisional',
    coverage: { from: '2026-01-01', until: '2027-01-01' }, holidayDates: holidays,
    makeUpWorkDates: ['2026-01-04','2026-02-14','2026-02-28','2026-05-09','2026-09-20','2026-10-10'],
    sources: ['https://www.gov.cn/zhengce/zhengceku/202511/content_7047091.htm', 'https://www.beijing.gov.cn/zhengce/zhengcefagui/202511/t20251104_4258873.html'],
  },
  models: [
    { id: 'deepseek-flash', aliases: ['deepseek-v4-flash','deepseek-v4-flash-vision-exp'],
      peak: { cacheHit: '0.006', cacheMiss: '0.30', output: '1.20' }, offPeak: { cacheHit: '0.003', cacheMiss: '0.15', output: '0.60' } },
    { id: 'deepseek-v4-pro', aliases: [],
      peak: { cacheHit: '0.044', cacheMiss: '1.32', output: '3.96' }, offPeak: { cacheHit: '0.022', cacheMiss: '0.66', output: '1.98' } },
  ],
});
