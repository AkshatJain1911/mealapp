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

/** Monday = 0 … Sunday = 6. */
export const weekdayOfIso = (iso: string): number => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;

export function momentOf(date: Date): Moment {
  const ist = new Date(date.getTime() + IST_OFFSET_MIN * 60_000);
  const iso = ist.toISOString().slice(0, 10);
  const weekday = weekdayOfIso(iso);
  return { iso, weekday, minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes(), monday: addDaysIso(iso, -weekday) };
}

// ─── Development override ────────────────────────────────────────────────────────────────────
// Development builds only: a day and a time. The dev panel offers the days of the household's own week, so
// testing can't roll the saved week over and lose it. In production this is all dead code.

export const DEV_CLOCK_KEY = 'mealapp.dev.clock';
export const DEV = process.env.NODE_ENV === 'development';

export interface DevClock {
  weekday: number;
  minutes: number;
  /** The exact date, for a week that doesn't start on a Monday. Absent: that weekday of the current calendar week. */
  iso?: string;
}

function readDev(): DevClock | null {
  if (!DEV) return null;
  try {
    const raw = JSON.parse(window.localStorage.getItem(DEV_CLOCK_KEY) ?? 'null') as Partial<DevClock> | null;
    if (!raw || !Number.isInteger(raw.weekday) || !Number.isInteger(raw.minutes)) return null;
    const iso = typeof raw.iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.iso) && !Number.isNaN(Date.parse(raw.iso)) ? { iso: raw.iso } : {};
    return { weekday: Math.min(6, Math.max(0, raw.weekday!)), minutes: Math.min(1439, Math.max(0, raw.minutes!)), ...iso };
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
  const iso = dev.iso ?? addDaysIso(real.monday, dev.weekday);
  const weekday = weekdayOfIso(iso);
  return { iso, weekday, minutes: dev.minutes, monday: addDaysIso(iso, -weekday) };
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
