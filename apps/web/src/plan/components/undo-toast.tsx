import { pt } from '@/i18n/plan';
import type { Toast } from '../reducer';

/** What just changed, with Undo. The live region stays mounted so screen readers hear each toast. */
export function UndoToast({ toast, onUndo }: { toast: Toast | null; onUndo: () => void }) {
  return (
    <div role="status" className="pointer-events-none absolute inset-x-4 z-30" style={{ bottom: 'calc(106px + env(safe-area-inset-bottom))' }}>
      {toast && (
        <div key={toast.id} className="wp-a pointer-events-auto box-border flex min-h-[60px] items-center gap-3 rounded-[26px] bg-[#14140F] py-2 pr-2 pl-5 text-[#EFEDE7]">
          <span className="flex-1 basis-0 text-[14px] leading-[1.35] font-semibold">{toast.text}</span>
          {toast.undo && (
            <button type="button" onClick={onUndo} className="h-11 shrink-0 rounded-[22px] border-0 bg-[#3A3A31] px-[18px] text-[14px] font-bold text-[#B8E0A8]">
              {pt('toast.undo')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
