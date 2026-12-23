import type { ReactNode } from 'react';

/**
 * The front of a shopping basket: a thick rim with a label on it, and a woven body that runs down to
 * the bottom of its box. Whatever lies behind the rim (rendered before this) looks out over it.
 */
export function BasketFront({ label, rim = 28 }: { label: ReactNode; rim?: number }) {
  return (
    <>
      <svg viewBox="0 0 340 200" preserveAspectRatio="none" fill="none" className="absolute inset-x-[14px] bottom-0 w-[calc(100%-28px)]" style={{ top: rim / 2, height: `calc(100% - ${rim / 2}px)` }}>
        <path d="M0 0H340L318 200H22Z" fill="#33421A" />
        <g stroke="#9CC04A" strokeWidth="7" strokeLinecap="round" vectorEffect="non-scaling-stroke">
          <path d="M57 0 67 200M113.500 0 119 200M170 0V200M226.500 0 221 200M283 0 273 200" vectorEffect="non-scaling-stroke" />
          <path d="M7 38H333M12 84H328M17 130H323M22 176H318" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      <div className="absolute inset-x-0 top-0 flex items-center justify-center rounded-full bg-[#CDF56A] text-[14px] font-extrabold tracking-[-0.2px] text-[#12180A] tabular-nums shadow-[0_5px_0_rgb(0_0_0/0.28)]" style={{ height: rim }}>
        {label}
      </div>
    </>
  );
}
