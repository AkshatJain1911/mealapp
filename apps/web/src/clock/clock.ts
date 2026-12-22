/**
 * Today, in IST: the date, the weekday (Monday = 0), minutes after midnight and the week's Monday.
 * Every screen reads the time from here, so the development panel can set it for testing.
 */

const IST_OFFSET_MIN = 330;

export interface Moment {
  /** YYYY-MM-DD in IST. */
  iso: string;
  /** Monday = 0 … Sunday = 6. */
  weekday: number;
  /** Minutes after midnight, IST. */
  minutes: number;
  /** The Monday of this week, YYYY-MM-DD. */
  monday: string;
}

export function addDaysIso(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function momentOf(date: Date): Moment {
  const ist = new Date(date.getTime() + IST_OFFSET_MIN * 60_000);
  const iso = ist.toISOString().slice(0, 10);
  const weekday = (ist.getUTCDay() + 6) % 7;
  return { iso, weekday, minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes(), monday: addDaysIso(iso, -weekday) };
}

// ─── Development override ────────────────────────────────────────────────────────────────────
// Development builds only: a weekday of the current week and a time. The week itself never changes,
// so testing can't roll the saved week over and lose it. In production this is all dead code.

export const DEV_CLOCK_KEY = 'mealapp.dev.clock';
export const DEV = process.env.NODE_ENV === 'development';

export interface DevClock {
  weekday: number;
  minutes: number;
}

function readDev(): DevClock | null {
  if (!DEV) return null;
  try {
    const raw = JSON.parse(window.localStorage.getItem(DEV_CLOCK_KEY) ?? 'null') as Partial<DevClock> | null;
    if (!raw || !Number.isInteger(raw.weekday) || !Number.isInteger(raw.minutes)) return null;
    return { weekday: Math.min(6, Math.max(0, raw.weekday!)), minutes: Math.min(1439, Math.max(0, raw.minutes!)) };
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();

export function setDevClock(c: DevClock | null): void {
  if (!DEV) return;
  try {
    if (c) window.localStorage.setItem(DEV_CLOCK_KEY, JSON.stringify(c));
    else window.localStorage.removeItem(DEV_CLOCK_KEY);
  } catch {
    // Storage blocked: the override can't be kept.
  }
  cached = null;
  listeners.forEach((l) => l());
}

export function devClock(): DevClock | null {
  return readDev();
}

/** The moment now, with the development override applied. */
export function currentMoment(at: Date = new Date()): Moment {
  const real = momentOf(at);
  const dev = typeof window === 'undefined' ? null : readDev();
  if (!dev) return real;
  return { iso: addDaysIso(real.monday, dev.weekday), weekday: dev.weekday, minutes: dev.minutes, monday: real.monday };
}

// ─── For useSyncExternalStore: a snapshot that changes once a minute ─────────────────────────────

let cached: Moment | null = null;
let cachedKey = '';

export function getMoment(): Moment {
  const m = currentMoment();
  const key = `${m.iso}|${m.minutes}`;
  if (!cached || key !== cachedKey) {
    cached = m;
    cachedKey = key;
  }
  return cached;
}

export function subscribeClock(cb: () => void): () => void {
  listeners.add(cb);
  const timer = window.setInterval(cb, 30_000);
  const onVisible = () => {
    if (document.visibilityState === 'visible') cb();
  };
  document.addEventListener('visibilitychange', onVisible);
  const onStorage = (e: StorageEvent) => {
    if (e.key === DEV_CLOCK_KEY) {
      cached = null;
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('storage', onStorage);
  };
}
