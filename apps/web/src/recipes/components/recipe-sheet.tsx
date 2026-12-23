'use client';

import { Fragment, useEffect, useMemo, useRef, useState, type FocusEvent, type ReactNode } from 'react';
import { appSteps } from '@/home/dishes';
import { ht } from '@/i18n/home';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import type { PlanDish } from '@/plan/types';
import { appStore, type UndoToken } from '@/store/app-store';
import type { AppDoc } from '@/store/doc';
import { useAppDoc } from '@/store/use-app-doc';
import { parseText } from '../parse';
import { PhotoError, resizePhoto } from '../photo';
import { PHOTO_MAX_BYTES, type ReadOutcome } from '../read-types';
import { MAX_SERVES, type MyRecipe } from '../types';
import { scaledIngredients, stepsWithNotes, unmatchedLines } from '../use';

type View = 'home' | 'text' | 'camera' | 'review';
type CamError = 'blurry' | 'no_recipe' | 'too_large' | 'failed' | 'offline' | 'camera' | 'open';
type Cam = { phase: 'ready' } | { phase: 'reading' } | { phase: 'error'; error: CamError };

interface Draft {
  serves: number;
  ing: string;
  steps: string;
  /** Lines to check, highlighted while they still read the same. */
  unsure: string[];
  from: 'text' | 'photo' | 'edit';
  sample: boolean;
}

const lines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
/** Long enough that the reading screen is seen, even when the sample comes back at once. */
const MIN_READ_MS = 1200;
const RAW_KEY = (dish: string) => `mealapp.recipe.typed.${dish}`;

function loadRaw(dish: string): string {
  try { return window.sessionStorage.getItem(RAW_KEY(dish)) ?? ''; } catch { return ''; }
}
function saveRaw(dish: string, raw: string) {
  try {
    if (raw) window.sessionStorage.setItem(RAW_KEY(dish), raw);
    else window.sessionStorage.removeItem(RAW_KEY(dish));
  } catch { /* private mode: typed text lives as long as the sheet */ }
}

/** iOS Safari leaves a focused field under the keyboard: bring it back once the keyboard is up. */
const keepInView = (e: FocusEvent<HTMLElement>) => {
  const el = e.currentTarget;
  window.setTimeout(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 320);
};

/**
 * A dish's recipe, and the household's own: add it from a photo or by typing, always check it on
 * "Did we get it right?" before it is saved, switch it on or off, edit or remove it. A thali has two
 * dishes; a switch at the top picks which.
 */
export function RecipeSheet({ dishes, people, alsoOnSave, onToast, onClose }: {
  dishes: PlanDish[];
  /** The household's size: the recipe's ingredients are adjusted to it. */
  people: number;
  /** More to change in the same write as the save (Today's "items needed"), so one Undo covers both. */
  alsoOnSave?: (doc: AppDoc, dishId: string) => AppDoc;
  onToast: (text: string, token: UndoToken | null) => void;
  onClose: () => void;
}) {
  const doc = useAppDoc();
  const [at, setAt] = useState(0);
  const dish = dishes[Math.min(at, dishes.length - 1)]!;
  const own: MyRecipe | null = doc?.recipes[dish.id] ?? null;
  const [view, setView] = useState<View>('home');
  const [raw, setRaw] = useState(() => loadRaw(dish.id));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cam, setCam] = useState<Cam>({ phase: 'ready' });
  const [preview, setPreview] = useState<string | null>(null);
  const reading = useRef<AbortController | null>(null);

  useEffect(() => () => reading.current?.abort(), []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pickDish = (k: number) => {
    setAt(k);
    setRaw(loadRaw(dishes[k]!.id));
  };
  const typed = (v: string) => {
    setRaw(v);
    saveRaw(dish.id, v);
  };

  const openText = () => { reading.current?.abort(); setView('text'); };
  const openCamera = () => { setCam({ phase: 'ready' }); setPreview(null); setView('camera'); };

  const readText = () => {
    if (!raw.trim()) return;
    const p = parseText(raw);
    setDraft({ serves: p.serves ?? people, ing: p.ingredients.join('\n'), steps: p.steps.join('\n'), unsure: p.unsure, from: 'text', sample: false });
    setView('review');
  };

  const readPhoto = async (file: File) => {
    if (file.size > PHOTO_MAX_BYTES) { setCam({ phase: 'error', error: 'too_large' }); return; }
    if (!navigator.onLine) { setCam({ phase: 'error', error: 'offline' }); return; }
    setPreview(URL.createObjectURL(file));
    setCam({ phase: 'reading' });
    reading.current?.abort();
    const ctl = new AbortController();
    reading.current = ctl;
    const started = Date.now();
    let outcome: ReadOutcome | { ok: false; error: CamError };
    try {
      const image = await resizePhoto(file);
      const res = await fetch('/api/recipe/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: image.data, media_type: image.media_type, dish_id: dish.id }),
        signal: ctl.signal,
      });
      outcome = (await res.json()) as ReadOutcome;
    } catch (e) {
      if (ctl.signal.aborted) return;
      outcome = { ok: false, error: e instanceof PhotoError ? e.kind : navigator.onLine ? 'failed' : 'offline' };
    }
    const wait = MIN_READ_MS - (Date.now() - started);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    if (ctl.signal.aborted) return;
    if (!outcome.ok) { setCam({ phase: 'error', error: outcome.error }); return; }
    const r = outcome.recipe;
    setDraft({ serves: r.serves ?? people, ing: r.ingredients.join('\n'), steps: r.steps.join('\n'), unsure: r.unsure, from: 'photo', sample: outcome.sample });
    setView('review');
  };

  const flip = () => {
    if (!own) return;
    appStore.update((d) => ({ ...d, recipes: { ...d.recipes, [dish.id]: { ...own, on: !own.on } } }));
  };
  const remove = () => {
    const token = appStore.update((d) => {
      const recipes = { ...d.recipes };
      delete recipes[dish.id];
      return { ...d, recipes };
    });
    onToast(ht('rec.removed'), token);
    onClose();
  };
  const edit = () => {
    if (!own) return;
    setDraft({ serves: own.serves, ing: own.ingredients.join('\n'), steps: own.steps.join('\n'), unsure: [], from: 'edit', sample: false });
    setView('review');
  };
  const save = () => {
    if (!draft || lines(draft.steps).length === 0) return;
    const recipe: MyRecipe = {
      dish_id: dish.id, serves: draft.serves, ingredients: lines(draft.ing), steps: lines(draft.steps), on: true, saved_at: new Date().toISOString(),
    };
    const token = appStore.update((d) => {
      const saved = { ...d, recipes: { ...d.recipes, [dish.id]: recipe } };
      return alsoOnSave ? alsoOnSave(saved, dish.id) : saved;
    });
    typed('');
    onToast(ht('rec.saved', { dish: dish.name }), token);
    onClose();
  };

  const dark = view === 'camera';
  const title = view === 'text' ? ht('rec.add.title') : view === 'review' ? ht('rec.review.title') : view === 'camera' ? ht('rec.cam.label') : dish.name;

  return (
    <Sheet
      label={title}
      onClose={onClose}
      className={dark
        ? 'daylight top-0 flex flex-col bg-[#14140F] px-5 text-[#EFEDE7]'
        : 'flex h-[min(744px,calc(100%-24px))] flex-col rounded-t-[34px] bg-sheet px-4 pt-[22px]'}
      style={dark
        ? { paddingTop: 'calc(20px + env(safe-area-inset-top))', paddingBottom: 'calc(30px + env(safe-area-inset-bottom))' }
        : { paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => dark ? (
        <CameraView
          grab={grab}
          cam={cam}
          preview={preview}
          onFile={readPhoto}
          onRefused={() => setCam({ phase: 'error', error: 'camera' })}
          onRetry={openCamera}
          onType={openText}
          onClose={onClose}
        />
      ) : (
        <>
          <div {...grab} className="flex items-center gap-3 pl-[6px]">
            <h2 className="m-0 flex-1 basis-0 text-[26px] leading-[1.12] font-extrabold tracking-[-1px]">{title}</h2>
            <CloseButton onClose={onClose} />
          </div>
          {view === 'home' && dishes.length > 1 && (
            <div role="group" aria-label={ht('rec.which_dish')} className="mt-3 flex gap-[7px] pl-[6px]">
              {dishes.map((d, k) => (
                <button key={d.id} type="button" aria-pressed={k === at} onClick={() => pickDish(k)} className="h-11 rounded-[22px] border-0 px-4 text-[14px] font-bold" style={{ background: k === at ? 'var(--color-ink)' : 'var(--color-card)', color: k === at ? 'var(--color-paper)' : 'var(--color-ink)' }}>
                  {d.name}
                </button>
              ))}
            </div>
          )}
          {view === 'home' && <HomeView dish={dish} own={own} people={people} onCamera={openCamera} onType={openText} onFlip={flip} onEdit={edit} onRemove={remove} />}
          {view === 'text' && (
            <div className="mt-[14px] flex min-h-0 flex-1 basis-0 flex-col gap-[10px]">
              <label htmlFor="rec-paste" className="px-[6px] text-[14px] leading-[1.45] text-muted">{ht('rec.paste.label')}</label>
              <textarea
                id="rec-paste"
                value={raw}
                onChange={(e) => typed(e.target.value)}
                onFocus={keepInView}
                placeholder={ht('rec.paste.hint')}
                autoCapitalize="sentences"
                className="box-border min-h-0 flex-1 basis-0 resize-none rounded-[28px] border-0 bg-card p-5 text-[16px] leading-[1.55] text-ink outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:outline-ink"
              />
              <button
                type="button"
                onClick={readText}
                disabled={!raw.trim()}
                className="h-[60px] shrink-0 rounded-[30px] border-0 text-[17px] font-bold text-cta-ink"
                style={{ background: raw.trim() ? 'var(--color-cta)' : 'var(--color-off)' }}
              >
                {ht('rec.continue')}
              </button>
            </div>
          )}
          {view === 'review' && draft && <ReviewView draft={draft} people={people} onChange={(p) => setDraft({ ...draft, ...p })} onSave={save} />}
        </>
      )}
    </Sheet>
  );
}

// ─── The dish's recipe, and the household's own ────────────────────────────────────────────────

function HomeView({ dish, own, people, onCamera, onType, onFlip, onEdit, onRemove }: {
  dish: PlanDish;
  own: MyRecipe | null;
  people: number;
  onCamera: () => void;
  onType: () => void;
  onFlip: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const using = !!own?.on;
  const chips = using ? scaledIngredients(own!, people) : [];
  const app = appSteps(dish.id);
  const steps: { text: string; note?: string }[] = using ? stepsWithNotes(own!, people)
    : app.length ? app.map((text) => ({ text })) : [{ text: ht('cook.no_steps', { dish: dish.name.toLowerCase() }) }];
  return (
    <div className="wp-scroll mt-4 flex min-h-0 flex-1 basis-0 flex-col gap-[10px] overflow-y-auto overscroll-contain">
      {!own && (
        <div className="daylight shrink-0 rounded-[30px] bg-go pt-5 pr-4 pb-4 pl-5">
          <div className="text-[20px] font-extrabold tracking-[-0.6px]">{ht('rec.make.title')}</div>
          <div className="mt-1 text-[14px] leading-[1.45] text-[#2B4030]">{ht('rec.make.body')}</div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={onCamera} className="flex h-24 flex-col justify-center gap-[10px] rounded-[24px] border-0 bg-ink px-4 text-left text-[16px] font-bold text-paper">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z" stroke="var(--color-go)" strokeWidth="2.2" strokeLinejoin="round" /><circle cx="12" cy="13" r="3.5" stroke="var(--color-go)" strokeWidth="2.2" /></svg>
              {ht('rec.photo')}
            </button>
            <button type="button" onClick={onType} className="flex h-24 flex-col justify-center gap-[10px] rounded-[24px] border-0 bg-[rgba(255,255,255,0.65)] px-4 text-left text-[16px] font-bold text-ink">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinejoin="round" /></svg>
              {ht('rec.type')}
            </button>
          </div>
        </div>
      )}
      {own && (
        <button
          type="button"
          role="switch"
          aria-checked={using}
          onClick={onFlip}
          className={`flex min-h-20 shrink-0 items-center justify-between gap-[14px] rounded-[28px] border-0 py-[14px] pr-[18px] pl-5 text-left font-bold text-ink ${using ? 'daylight' : ''}`}
          style={{ background: using ? 'var(--color-go)' : 'var(--color-card)' }}
        >
          <span>
            <span className="block text-[18px] font-extrabold tracking-[-0.4px]">{ht('rec.use')}</span>
            <span className="mt-[2px] block text-[14px] leading-[1.35] font-medium text-soft">{ht(using ? 'rec.use.on' : 'rec.use.off')}</span>
          </span>
          <span aria-hidden="true" className="box-border flex h-[34px] w-14 shrink-0 rounded-[17px] p-1" style={{ background: using ? 'var(--color-ink)' : 'var(--color-off)', justifyContent: using ? 'flex-end' : 'flex-start' }}>
            <span className="size-[26px] rounded-full bg-white" />
          </span>
        </button>
      )}
      <div className="shrink-0 rounded-[30px] bg-card p-5">
        <div className="text-[17px] font-extrabold tracking-[-0.4px]">{ht(using ? 'rec.yours' : 'rec.app', { n: people })}</div>
        {chips.length > 0 && (
          <ul className="m-0 mt-[10px] flex list-none flex-wrap gap-[6px] p-0">
            {chips.map((t, k) => <li key={k} className="rounded-[14px] bg-sheet px-3 py-[7px] text-[14px] font-semibold">{t}</li>)}
          </ul>
        )}
        <ol className="mt-[14px] mb-0 list-decimal pl-[22px] text-[15px] leading-[1.5] text-soft">
          {steps.map((s, k) => (
            <li key={k} className="mb-2 pl-1">
              {s.text}
              {s.note && <span className="mt-1 block rounded-[12px] bg-note px-[10px] py-[6px] text-[13px] leading-[1.4] font-semibold text-note-ink">{s.note}</span>}
            </li>
          ))}
        </ol>
      </div>
      {own && (
        <div className="grid shrink-0 grid-cols-3 gap-[7px]">
          <button type="button" onClick={onEdit} className="h-[50px] rounded-[25px] border-0 bg-card text-[14px] font-bold text-ink">{ht('rec.edit')}</button>
          <button type="button" onClick={onCamera} className="h-[50px] rounded-[25px] border-0 bg-card text-[14px] font-bold text-ink">{ht('rec.new_photo')}</button>
          <button type="button" onClick={onRemove} className="h-[50px] rounded-[25px] border-0 bg-card text-[14px] font-bold text-bad">{ht('rec.remove')}</button>
        </div>
      )}
    </div>
  );
}

// ─── Did we get it right? ─────────────────────────────────────────────────────────────────────

function ReviewView({ draft, people, onChange, onSave }: {
  draft: Draft;
  people: number;
  onChange: (p: Partial<Draft>) => void;
  onSave: () => void;
}) {
  const [more, setMore] = useState(draft.serves > 6);
  const present = useMemo(() => {
    const all = new Set([...lines(draft.ing), ...lines(draft.steps)]);
    return draft.unsure.filter((u) => all.has(u.trim()));
  }, [draft.ing, draft.steps, draft.unsure]);
  const unlisted = useMemo(() => unmatchedLines(lines(draft.ing)), [draft.ing]);
  const noSteps = lines(draft.steps).length === 0;
  const choices = more ? Array.from({ length: MAX_SERVES }, (_, k) => k + 1) : [1, 2, 3, 4, 5, 6];

  return (
    <>
      <div className="wp-scroll mt-3 flex min-h-0 flex-1 basis-0 flex-col gap-[10px] overflow-y-auto overscroll-contain">
        {draft.sample && (
          <div className="shrink-0 rounded-[22px] bg-[#DCD2F0] text-dark px-[18px] py-[14px] text-[14px] leading-[1.45]">
            <b>{ht('rec.sample')}.</b> {ht('rec.sample.why')}
          </div>
        )}
        {present.length > 0 && (
          <div role="status" className="shrink-0 rounded-[22px] bg-note px-[18px] py-[14px] text-[14px] leading-[1.45] text-note-ink">
            {present.length === 1
              ? <><b>{ht('rec.check.one', { line: present[0]! })}</b> {ht(draft.from === 'photo' ? 'rec.check.photo' : 'rec.check.text')}</>
              : <><b>{ht('rec.check.many', { n: present.length })}</b> {ht('rec.check.many_sub')}</>}
          </div>
        )}
        <div className="shrink-0 rounded-[26px] bg-card pt-[14px] pr-4 pb-4 pl-5">
          <div id="rec-serves" className="text-[15px] font-bold">{ht('rec.serves.q')}</div>
          <div role="group" aria-labelledby="rec-serves" className="mt-[10px] grid grid-cols-6 gap-1 min-[380px]:gap-[6px]">
            {choices.map((n) => {
              const on = n === draft.serves;
              return (
                <button key={n} type="button" aria-pressed={on} onClick={() => onChange({ serves: n })} className="aspect-square w-full max-w-[46px] rounded-full border-0 p-0 text-[16px] font-bold" style={{ background: on ? 'var(--color-ink)' : 'var(--color-paper)', color: on ? 'var(--color-paper)' : 'var(--color-ink)' }}>
                  {n}
                </button>
              );
            })}
          </div>
          <div className="mt-[9px] flex items-center justify-between gap-3">
            <span className="text-[13px] text-muted">{ht(draft.serves === people ? 'rec.scale.same' : 'rec.scale.diff', { n: people })}</span>
            {draft.serves <= 6 && (
              <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="-my-3 h-11 shrink-0 border-0 bg-transparent px-1 text-[13px] font-bold text-ink underline underline-offset-2">
                {ht(more ? 'rec.serves.fewer' : 'rec.serves.more')}
              </button>
            )}
          </div>
        </div>
        <LinesField id="rec-ing" label={ht('rec.ingredients')} value={draft.ing} marks={present} lineHeight={1.6} onChange={(ing) => onChange({ ing })}>
          {unlisted.length > 0 && <p className="mt-2 mb-0 text-[13px] leading-[1.4] text-muted">{ht('rec.not_listed', { items: unlisted.join(', ') })}</p>}
        </LinesField>
        <LinesField id="rec-steps" label={ht('rec.steps')} value={draft.steps} marks={present} lineHeight={1.55} onChange={(steps) => onChange({ steps })} />
      </div>
      <button
        type="button"
        onClick={onSave}
        disabled={noSteps}
        className="mt-3 h-[60px] shrink-0 rounded-[30px] border-0 text-[17px] font-bold text-cta-ink"
        style={{ background: noSteps ? 'var(--color-off)' : 'var(--color-cta)' }}
      >
        {ht('rec.save')}
      </button>
    </>
  );
}

/**
 * A textarea that grows with its text, with unsure lines highlighted behind it. The highlight is a
 * copy of the text drawn underneath in the same font; it goes as soon as the line is edited.
 */
function LinesField({ id, label, value, marks, lineHeight, onChange, children }: {
  id: string;
  label: string;
  value: string;
  marks: string[];
  lineHeight: number;
  onChange: (v: string) => void;
  children?: ReactNode;
}) {
  const set = new Set(marks.map((m) => m.trim()));
  const text = `box-border m-0 p-0 text-[16px] whitespace-pre-wrap break-words`;
  return (
    <div className="shrink-0 rounded-[26px] bg-card px-5 pt-4 pb-3 focus-within:outline-2 focus-within:outline-ink">
      <label htmlFor={id} className="text-[15px] font-bold">{label}</label>
      <div className="mt-[6px] grid">
        <div aria-hidden="true" className={`${text} col-start-1 row-start-1 text-transparent`} style={{ lineHeight }}>
          {value.split('\n').map((line, k) => (
            <Fragment key={k}>
              {k > 0 && '\n'}
              {line.trim() && set.has(line.trim()) ? <mark className="rounded-[4px] bg-note text-transparent text-note-ink">{line}</mark> : line}
            </Fragment>
          ))}
          {'\n'}
        </div>
        <textarea
          id={id}
          value={value}
          rows={1}
          onChange={(e) => onChange(e.target.value)}
          onFocus={keepInView}
          autoCapitalize="sentences"
          className={`${text} col-start-1 row-start-1 block h-full w-full resize-none overflow-hidden border-0 bg-transparent font-[inherit] text-ink outline-none`}
          style={{ lineHeight }}
        />
      </div>
      {children}
    </div>
  );
}

// ─── The camera ───────────────────────────────────────────────────────────────────────────────

const ERROR_TEXT: Record<CamError, Parameters<typeof ht>[0]> = {
  blurry: 'rec.err.blurry', no_recipe: 'rec.err.no_recipe', too_large: 'rec.err.too_large', failed: 'rec.err.failed',
  offline: 'rec.err.offline', camera: 'rec.err.camera', open: 'rec.err.open',
};

/**
 * The phone's own camera or gallery, through a file input: no camera permission is held by the
 * page. A camera that is blocked, or a photo not taken, shows up as the picker being cancelled.
 */
function CameraView({ grab, cam, preview, onFile, onRefused, onRetry, onType, onClose }: {
  grab: { onPointerDown: (e: React.PointerEvent) => void; style: React.CSSProperties };
  cam: Cam;
  preview: string | null;
  onFile: (f: File) => void;
  onRefused: () => void;
  onRetry: () => void;
  onType: () => void;
  onClose: () => void;
}) {
  const shoot = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = shoot.current;
    if (!el) return;
    el.addEventListener('cancel', onRefused);
    return () => el.removeEventListener('cancel', onRefused);
  }, [onRefused]);

  // A camera already blocked for this site: say so before they try.
  useEffect(() => {
    let live = true;
    navigator.permissions?.query({ name: 'camera' as PermissionName })
      .then((p) => { if (live && p.state === 'denied') onRefused(); })
      .catch(() => { /* not supported (Safari, Firefox): the picker will tell */ });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const picked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = ''; // the same photo can be picked again
    if (f) onFile(f);
  };

  const reading = cam.phase === 'reading';
  const error = cam.phase === 'error' ? cam.error : null;
  const titleText = reading ? ht('rec.cam.reading') : ht('rec.cam.title');

  return (
    <>
      <div {...grab} className="flex items-center justify-between gap-3">
        <h2 aria-live="polite" className="m-0 text-[20px] font-extrabold tracking-[-0.6px]">{titleText}</h2>
        <CloseButton onClose={onClose} />
      </div>
      <div className="relative my-[18px] min-h-0 flex-1 basis-0 overflow-hidden rounded-[30px] bg-[#6B5B48]">
        {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL, never optimised */}
        {preview && <img src={preview} alt="" className="absolute inset-0 size-full object-cover" />}
        <div aria-hidden="true" className="absolute inset-5 rounded-[24px] border-[3px] border-[#B8E0A8]" />
        {reading && <div aria-hidden="true" className="hm-scan absolute inset-x-5 top-[60px] h-[5px] rounded-[3px] bg-[#B8E0A8]" />}
        {!preview && !error && (
          <p className="absolute inset-x-10 top-1/2 m-0 -translate-y-1/2 text-center text-[16px] leading-[1.45] font-semibold text-[#EFEDE7]">{ht('rec.cam.hint')}</p>
        )}
        {error && (
          <div role="alert" className="absolute inset-x-8 top-1/2 -translate-y-1/2 rounded-[24px] bg-[#EFEDE7] p-5 text-[#14140F]">
            <p className="m-0 text-[16px] leading-[1.45] font-semibold">{ht(ERROR_TEXT[error])}</p>
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" onClick={onType} className="h-12 rounded-[24px] border-0 bg-[#14140F] text-[15px] font-bold text-[#EFEDE7]">{ht('rec.type_instead')}</button>
              <button type="button" onClick={onRetry} className="h-12 rounded-[24px] border-0 bg-white text-[15px] font-bold text-[#14140F]">{ht(error === 'no_recipe' ? 'rec.new_photo' : 'rec.try_again')}</button>
            </div>
          </div>
        )}
      </div>
      <input ref={shoot} type="file" accept="image/*" capture="environment" onChange={picked} className="hidden" tabIndex={-1} aria-hidden="true" />
      <input ref={gallery} type="file" accept="image/*" onChange={picked} className="hidden" tabIndex={-1} aria-hidden="true" />
      {reading ? (
        <div className="flex h-[84px] items-center justify-center text-[15px] text-[#BDBBB0]">{ht('rec.cam.fix')}</div>
      ) : (
        <div className="grid h-[84px] grid-cols-[1fr_84px_1fr] items-center">
          <button type="button" onClick={() => gallery.current?.click()} className="h-12 border-0 bg-transparent text-[15px] font-bold text-[#EFEDE7]">{ht('rec.cam.gallery')}</button>
          <button type="button" onClick={() => shoot.current?.click()} aria-label={ht('rec.cam.take')} className="box-border flex size-[84px] items-center justify-center rounded-full border-4 border-[#EFEDE7] bg-transparent p-0">
            <span className="size-16 rounded-full bg-[#EFEDE7]" />
          </button>
          <button type="button" onClick={onType} className="h-12 border-0 bg-transparent text-[15px] font-bold text-[#EFEDE7]">{ht('rec.cam.type')}</button>
        </div>
      )}
    </>
  );
}
