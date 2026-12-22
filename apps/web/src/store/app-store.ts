/**
 * The one store for Today, Week and Groceries: a single localStorage entry (`mealapp.v2`).
 *
 * - Every screen reads it with useAppDoc() and writes with update(). A write notifies every screen
 *   in this tab at once (Next keeps left routes mounted but hidden) and other tabs via `storage`.
 * - Storage can be missing or throw (disabled, private modes, quota). Then the document lives in
 *   memory for this visit, and v1 data is left untouched.
 * - First run of v2: the v1 keys are migrated, v2 is written, read back and checked, and only then
 *   are the v1 keys removed. If anything fails, v1 stays and the app carries on.
 * - Undo: update() returns a token. undo(token) only works while nothing else has changed since
 *   (canUndo); after any other change the Undo button goes away instead of wiping that change.
 */
import { currentMoment } from '@/clock/clock';
import { planSource } from '@/plan/source';
import { DOC_KEY, V1_GROCERIES_KEY, V1_PLAN_KEY, emptyDoc, migrateV1, parseDoc, rollover, type AppDoc, type FreshFor } from './doc';

export interface UndoToken {
  before: AppDoc;
  rev: number;
}

export interface StoreDeps {
  storage: () => Storage | null;
  weekOf: () => string;
  freshFor: FreshFor;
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

  function write(next: AppDoc): void {
    doc = next;
    json = JSON.stringify(next);
    try {
      deps.storage()?.setItem(DOC_KEY, json);
    } catch {
      // Quota or a revoked permission: the in-memory copy carries this visit.
    }
  }

  function load(weekOf: string): AppDoc {
    const s = deps.storage();
    if (!s) return doc && doc.week.week_of === weekOf ? doc : emptyDoc(weekOf);
    let saved: string | null = null;
    try {
      saved = s.getItem(DOC_KEY);
    } catch {
      saved = null;
    }
    const parsed = parseDoc(saved, weekOf, deps.freshFor);
    if (parsed.kind === 'ok') {
      json = JSON.stringify(parsed.doc);
      return parsed.doc;
    }
    if (parsed.kind === 'rolled') {
      write(parsed.doc);
      return parsed.doc;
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
    const migrated = v1Plan !== null || v1Groceries !== null ? migrateV1(v1Plan, v1Groceries, weekOf, deps.freshFor) : emptyDoc(weekOf);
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
    const weekOf = deps.weekOf();
    if (!doc) {
      doc = load(weekOf);
      if (!json) json = JSON.stringify(doc);
    } else if (doc.week.week_of !== weekOf) {
      // The week turned while the app was open.
      write(rollover(doc, weekOf, deps.freshFor, doc.week.week_of, doc.week.plan !== null));
      rev++;
    }
    return doc;
  }

  return {
    getDoc,
    update(fn) {
      const before = getDoc();
      const next = fn(before);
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
  weekOf: () => currentMoment().monday,
  freshFor: (weekOf) => planSource.getWeekPlan(weekOf).state,
});
