export interface ClockEnvironment {
  now(): number;
  everySecond(tick: () => void): () => void;
  onWake(resync: () => void): () => void;
}
/** Exactly one activation-owned timer; snapshots always come from the wall clock. */
export function createClock(env: ClockEnvironment) {
  let value = env.now(), disposed = false;
  const listeners = new Set<() => void>();
  const tick = () => {
    if (disposed) return;
    const next = env.now();
    if (next !== value) { value = next; for (const listener of [...listeners]) listener(); }
  };
  const stopTimer = env.everySecond(tick);
  let stopWake: () => void;
  try { stopWake = env.onWake(tick); }
  catch (error) { stopTimer(); throw error; }
  return {
    getSnapshot: () => value,
    subscribe(listener: () => void) {
      if (disposed) return () => {};
      listeners.add(listener); return () => { listeners.delete(listener); };
    },
    dispose() {
      if (disposed) return;
      disposed = true; stopTimer(); stopWake(); listeners.clear();
    },
  };
}

export function browserClockEnvironment(): ClockEnvironment {
  return {
    now: () => Date.now(),
    everySecond(tick) { const id = window.setInterval(tick, 1000); return () => window.clearInterval(id); },
    onWake(resync) {
      const visible = () => { if (document.visibilityState === 'visible') resync(); };
      window.addEventListener('focus', resync);
      window.addEventListener('pageshow', resync);
      document.addEventListener('visibilitychange', visible);
      return () => {
        window.removeEventListener('focus', resync);
        window.removeEventListener('pageshow', resync);
        document.removeEventListener('visibilitychange', visible);
      };
    },
  };
}
