/**
 * The one store for Today, Week and Groceries: a single localStorage entry (`mealapp.v2`; the
 * document inside is version 4 since plans carry their household).
 *
 * - Every screen reads it with useAppDoc() and writes with update(). A write notifies every screen
 *   in this tab at once (Next keeps left routes mounted but hidden) and other tabs via `storage`.
 * - Storage can be missing or throw (disabled, private modes, quota). Then the document lives in
 *   memory for this visit, and v1 data is left untouched.
 * - First run of v2: the v1 keys are migrated, v2 is written, read back and checked, and only then
 *   are the v1 keys removed. If anything fails, v1 stays and the app carries on.
 * - Upgrading an older document (v2, v3): the saved text is first copied to `mealapp.v2.backup`, the
 *   v4 document is written, read back and checked, and only then is the copy removed. If the check
 *   fails the copy stays (and the next load tries again from it, since v4 parsing accepts v2 and v3).
 * - A saved week whose plan no longer checks out starts again; its saved text is kept in
 *   `mealapp.v2.unreadable` rather than dropped.
 * - normalise runs on every load and every update: it keeps derived state (the grocery baseline) in step.
 * - Undo: update() returns a token. undo(token) only works while nothing else has changed since
 *   (canUndo); after any other change the Undo button goes away instead of wiping that change.
 */
import { currentMoment } from '@/clock/clock';
import { withBaseline } from '@/groceries/week-need';
import { currentHousehold } from '@/plan/household';
import { weekStart } from '@/plan/week';
import { planSource } from '@/plan/source';
// Registers standing.apply: repeats and ways of eating "from now on" go onto each new week.
import '@/wants/apply';
import { BACKUP_KEY, DOC_KEY, DOC_VERSION, UNREADABLE_KEY, V1_GROCERIES_KEY, V1_PLAN_KEY, emptyDoc, migrateV1, parseDoc, rollover, type AppDoc, type FreshFor } from './doc';

export interface UndoToken {
  before: AppDoc;
  rev: number;
}

export interface StoreDeps {
  storage: () => Storage | null;
  /** The start of the week today is in, given the saved week's start (null: nothing saved). */
  weekOf: (saved: string | null) => string;
  freshFor: FreshFor;
  /** Keeps derived state in step (the grocery baseline). Identity by default. */
  normalise?: (doc: AppDoc) => AppDoc;
}

export interface AppStore {
  getDoc(): AppDoc;
  update(fn: (doc: AppDoc) => AppDoc): UndoToken | null;
  canUndo(token: UndoToken | null | undefined): boolean;
  undo(token: UndoToken | null | undefined): boolean;
  subscribe(cb: () => void): () => void;
  /** Dev "Restart onboarding": removes v2 and the v1 keys. */
  clear(): void;
  /** For tests and the storage event: forget the cached document and read storage again. */
  reload(): void;
}

export function createAppStore(deps: StoreDeps): AppStore {
  let doc: AppDoc | null = null;
  let json = '';
  let rev = 0;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  const norm = deps.normalise ?? ((d: AppDoc) => d);

  function write(next: AppDoc): void {
    doc = next;
    json = JSON.stringify(next);
    try {
      deps.storage()?.setItem(DOC_KEY, json);
    } catch {
      // Quota or a revoked permission: the in-memory copy carries this visit.
    }
  }

  function load(): AppDoc {
    const s = deps.storage();
    if (!s) return emptyDoc(deps.weekOf(null));
    let saved: string | null = null;
    try {
      saved = s.getItem(DOC_KEY);
    } catch {
      saved = null;
    }
    // A backup left by an upgrade that didn't check out: start from it again.
    let backup: string | null = null;
    try {
      backup = s.getItem(BACKUP_KEY);
    } catch {
      backup = null;
    }
    const source = backup ?? saved;
    const weekOf = deps.weekOf(weekOfSaved(source));
    const parsed = parseDoc(source, weekOf, deps.freshFor);
    const v = versionOf(source);
    const isOld = v !== DOC_VERSION && typeof v === 'number';
    if (parsed.kind === 'rolled' && parsed.replaced && source !== null) {
      // The week's plan no longer reads: keep its text rather than drop it.
      try {
        if (s.getItem(UNREADABLE_KEY) === null) s.setItem(UNREADABLE_KEY, source);
      } catch {
        // Can't keep it: carry on in memory and leave the saved text where it is.
        doc = norm(parsed.doc);
        json = JSON.stringify(doc);
        return doc;
      }
    }
    if (parsed.kind === 'ok' && !isOld) {
      const d = norm(parsed.doc);
      json = JSON.stringify(parsed.doc);
      if (d !== parsed.doc) write(d);
      return d;
    }
    if (parsed.kind === 'ok' || parsed.kind === 'rolled' || parsed.kind === 'upgraded') {
      if (isOld && backup === null) {
        try {
          s.setItem(BACKUP_KEY, source!);
        } catch {
          // Can't keep a copy: don't overwrite the old data either. This visit runs in memory.
          doc = norm(parsed.doc);
          json = JSON.stringify(doc);
          return doc;
        }
      }
      const d = norm(parsed.doc);
      write(d);
      if (isOld) {
        // Remove the copy only once the new document reads back whole and valid.
        try {
          const back = s.getItem(DOC_KEY);
          const check = parseDoc(back, weekOf, deps.freshFor);
          if (back === json && check.kind === 'ok' && JSON.stringify(check.doc) === json) s.removeItem(BACKUP_KEY);
        } catch {
          // Keep the copy.
        }
      }
      return d;
    }
    // Saved but unreadable (damaged, or from a version this one doesn't know): keep the text, never just drop it.
    if (source !== null) {
      try {
        if (s.getItem(UNREADABLE_KEY) === null) s.setItem(UNREADABLE_KEY, source);
      } catch {
        // Can't keep it: carry on in memory and leave the saved text where it is.
        doc = norm(emptyDoc(weekOf));
        json = JSON.stringify(doc);
        return doc;
      }
    }
    // No (readable) v2: migrate v1 if there is any.
    let v1Plan: string | null = null;
    let v1Groceries: string | null = null;
    try {
      v1Plan = s.getItem(V1_PLAN_KEY);
      v1Groceries = s.getItem(V1_GROCERIES_KEY);
    } catch {
      // Unreadable v1: start empty, and leave v1 where it is.
    }
    const migrated = norm(v1Plan !== null || v1Groceries !== null ? migrateV1(v1Plan, v1Groceries, weekOf, deps.freshFor) : emptyDoc(weekOf));
    write(migrated);
    if (v1Plan !== null || v1Groceries !== null) {
      // Delete v1 only once v2 reads back whole and valid.
      try {
        const back = s.getItem(DOC_KEY);
        const check = parseDoc(back, weekOf, deps.freshFor);
        if (back === json && check.kind === 'ok' && JSON.stringify(check.doc) === json) {
          s.removeItem(V1_PLAN_KEY);
          s.removeItem(V1_GROCERIES_KEY);
        }
      } catch {
        // Keep v1.
      }
    }
    return migrated;
  }

  function getDoc(): AppDoc {
    if (!doc) {
      doc = load();
      if (!json) json = JSON.stringify(doc);
      return doc;
    }
    const weekOf = deps.weekOf(doc.week.week_of);
    if (doc.week.week_of !== weekOf) {
      // The week turned while the app was open.
      write(norm(rollover(doc, weekOf, deps.freshFor, doc.week.week_of, doc.week.plan !== null)));
      rev++;
    }
    return doc;
  }

  return {
    getDoc,
    update(fn) {
      const before = getDoc();
      const next = norm(fn(before));
      const nextJson = JSON.stringify(next);
      if (nextJson === json) return null;
      write(next);
      rev++;
      notify();
      return { before, rev };
    },
    canUndo: (t) => !!t && t.rev === rev && doc !== null,
    undo(t) {
      if (!t || t.rev !== rev) return false;
      write(t.before);
      rev++;
      notify();
      return true;
    },
    subscribe(cb) {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => {
        if (e.key !== DOC_KEY && e.key !== null) return;
        // A tab still running a version that doesn't know a week can be planned ahead (at the weekend) moves
        // it back and drops its plan. Taking that in would plan it again, which that tab would drop again, without end.
        if (doc?.week.plan && e.key === DOC_KEY && dropsPlan(e.newValue, doc.week.week_of)) return;
        doc = null;
        json = '';
        rev++;
        cb();
      };
      if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(cb);
        if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
      };
    },
    clear() {
      try {
        const s = deps.storage();
        s?.removeItem(DOC_KEY);
        s?.removeItem(BACKUP_KEY);
        s?.removeItem(V1_PLAN_KEY);
        s?.removeItem(V1_GROCERIES_KEY);
      } catch {
        // Nothing to clear.
      }
      doc = null;
      json = '';
      rev++;
      notify();
    },
    reload() {
      doc = null;
      json = '';
      rev++;
    },
  };
}

function versionOf(json: string | null): unknown {
  try {
    const raw: unknown = json === null ? null : JSON.parse(json);
    return raw && typeof raw === 'object' ? (raw as { v?: unknown }).v : undefined;
  } catch {
    return undefined;
  }
}

/** Whether a saved document is for an earlier week than this one and has no plan. */
function dropsPlan(json: string | null, weekOf: string): boolean {
  const start = weekOfSaved(json);
  return start !== null && start < weekOf && !(JSON.parse(json!) as { week: { plan?: unknown } }).week.plan;
}

/** The start of the saved week, or null when nothing readable says. */
function weekOfSaved(json: string | null): string | null {
  try {
    const raw = json === null ? null : (JSON.parse(json) as { week?: { week_of?: unknown } } | null);
    return typeof raw?.week?.week_of === 'string' ? raw.week.week_of : null;
  } catch {
    return null;
  }
}

function browserStorage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = `${DOC_KEY}.probe`;
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export const appStore: AppStore = createAppStore({
  storage: browserStorage,
  weekOf: (saved) => weekStart(saved, currentMoment().iso),
  freshFor: Object.assign((weekOf: string, never?: Record<string, true>) => planSource.makePlan(currentHousehold(), weekOf, never), { household: currentHousehold }),
  normalise: withBaseline,
});
