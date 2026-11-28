import type { Policy } from './core/policy.js';
import { civilDate, DAY } from './core/time.js';

export type DisplayMode = 'minimal' | 'compact' | 'detailed';
const modes: DisplayMode[] = ['compact', 'detailed', 'minimal'];
export const modeKey = 'peaktempo.f01.display-mode.v1';

export function readMode(storage: Pick<Storage, 'getItem'> | null): DisplayMode {
  try {
    const value = storage?.getItem(modeKey);
    return modes.includes(value as DisplayMode) ? value as DisplayMode : 'compact';
  } catch {
    return 'compact';
  }
}

/** Display-only ratio; no assumption that later policies use the same reduction. */
export function discountPercent(policy: Policy): number | null {
  const values = policy.models.flatMap((model) =>
    (['cacheHit', 'cacheMiss', 'output'] as const).map((key) => {
      const peak = Number(model.peak[key]);
      return peak > 0 ? (1 - Number(model.offPeak[key]) / peak) * 100 : NaN;
    })
  );
  const first = values[0]!;
  return Number.isFinite(first) && values.every((value) => Math.abs(value - first) < 1e-9) ? first : null;
}

/** Relative date is calculated in the display zone, not UTC or the host zone. */
export function shortTransition(at: number, now: number, zone: string, locale: string, hour12: boolean, t: (key: string) => string): string {
  const today = civilDate(now, zone);
  const target = civilDate(at, zone);
  const tomorrow = new Date(Date.parse(today + 'T00:00:00Z') + DAY).toISOString().slice(0, 10);
  const time = new Intl.DateTimeFormat(locale, { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: hour12 ? 'h12' : 'h23' }).format(at);
  const relative = target === today ? t('todayRelative') : target === tomorrow ? t('tomorrowRelative') : new Intl.DateTimeFormat(locale, { timeZone: zone, weekday: 'short', month: 'short', day: 'numeric' }).format(at);
  return /^(zh|ja|ko)(-|$)/.test(locale) ? `${relative} ${time}` : target === today || target === tomorrow ? `${t('transitionAt')} ${time} ${relative}` : `${t('transitionOn')} ${relative}, ${time}`;
}
