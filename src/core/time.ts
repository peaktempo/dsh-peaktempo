export const DAY = 86_400_000;
const civilFormatters = new Map<string, Intl.DateTimeFormat>();
export function timestamp(at: number): void {
  if (!Number.isSafeInteger(at) || Math.abs(at) > 8_640_000_000_000_000) throw new RangeError('Invalid millisecond timestamp');
}
export function civilDate(at: number, timezone: string): string {
  timestamp(at);
  let formatter = civilFormatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
    if (civilFormatters.size < 32) civilFormatters.set(timezone, formatter);
  }
  const parts = formatter.formatToParts(at);
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
const instantFormatters = new Map<string, Intl.DateTimeFormat>();
export function formatInstant(at: number, timezone: string, locale = 'en', hour12 = false): string {
  timestamp(at);
  const key = JSON.stringify([locale,timezone,hour12]);
  let formatter = instantFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { timeZone: timezone, year: 'numeric', month: 'short', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short', hourCycle: hour12 ? 'h12' : 'h23' });
    if (instantFormatters.size < 32) instantFormatters.set(key,formatter);
  }
  return formatter.format(at);
}
export function formatInterval(start: number, end: number, timezone: string, locale = 'en', hour12 = false): string {
  if (start >= end) throw new RangeError('Invalid interval');
  // Both dates stay visible across midnight, month/year changes, and DST folds.
  return `${formatInstant(start, timezone, locale, hour12)} – ${formatInstant(end, timezone, locale, hour12)}`;
}
export function countdown(next: number | null, now: number): number | null {
  timestamp(now);
  if (next === null) return null;
  timestamp(next);
  return Math.max(0, next - now);
}
