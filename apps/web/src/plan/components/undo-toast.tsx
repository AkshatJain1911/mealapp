import { pt } from '@/i18n/plan';

/** `undo` is whatever Undo restores; null (or a change made since) hides the button. */
type Toast = { id: number; text: string; undo: unknown };

/** What just changed, with Undo. The live region stays mounted so screen readers hear each toast. */
export function UndoToast({ toast, onUndo, bottom = 166 }: { toast: Toast | null; onUndo: () => void; bottom?: number }) {
  return (
    <div role="status" className="pointer-events-none absolute inset-x-4 z-30" style={{ bottom: `calc(${bottom}px + env(safe-area-inset-bottom))` }}>
      {toast && (
        <div key={toast.id} className="wp-a pointer-events-auto box-border flex min-h-[60px] items-center gap-3 rounded-[26px] bg-[#14140F] py-2 pr-2 pl-5 text-[#EFEDE7]">
          <span className="flex-1 basis-0 text-[14px] leading-[1.35] font-semibold">{toast.text}</span>
          {toast.undo != null && (
            <button type="button" onClick={onUndo} className="h-11 shrink-0 rounded-[22px] border-0 bg-[#3A3A31] px-[18px] text-[14px] font-bold text-[#B8E0A8]">
              {pt('toast.undo')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
