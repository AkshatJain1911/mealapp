import type { ReactNode } from 'react';

const EASE = 'duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';

/**
 * A meal as a glass row that a tap opens into a white card, and another tap closes. Both
 * faces stay mounted and trade height, so it grows instead of jumping. One button lies under them for the
 * tap, so it keeps the focus; buttons inside a face need `pointer-events-auto` to sit above it.
 */
export function ExpandCard({ open, label, onToggle, closed, opened }: {
  open: boolean;
  /** What the row says, for screen readers. */
  label: string;
  onToggle: () => void;
  closed: ReactNode;
  opened: ReactNode;
}) {
  const face = (on: boolean) =>
    `pointer-events-none relative grid transition-[grid-template-rows,opacity] ${EASE} ${on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`;
  return (
    <div className={`relative rounded-[28px] glass text-ink`}>
      <span aria-hidden="true" className={`absolute inset-0 rounded-[28px] bg-white transition-opacity ${EASE} ${open ? 'opacity-100' : 'opacity-0'}`} />
      <button type="button" aria-expanded={open} aria-label={label} onClick={onToggle} className="absolute inset-0 rounded-[28px] border-0 bg-transparent" />
      <div className={face(!open)} inert={open}>
        <div className="min-h-0 overflow-hidden">
          <div className="flex items-center gap-[14px] py-3 pr-[14px] pl-3">{closed}</div>
        </div>
      </div>
      <div className={`daylight ${face(open)}`} inert={!open}>
        <div className="min-h-0 overflow-hidden">
          <div className="flex items-center gap-[10px] py-[18px] pr-4 pl-5">{opened}</div>
        </div>
      </div>
    </div>
  );
}
