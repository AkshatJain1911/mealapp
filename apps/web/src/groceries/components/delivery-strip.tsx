import type { ReactNode } from 'react';
import Image from 'next/image';
import { gt } from '@/i18n/groceries';
import logo from '../instamart-square.png';

/**
 * Which app the groceries come from: its square logo with "Powered by Instamart" (Swiggy's rule for apps that use
 * it), then the days they are for, and a scooter on its way to the door once there is something to bring.
 */
export function DeliveryStrip({ eta, ride, children }: { /** Minutes to the door, when the app says. */ eta: string; ride: boolean; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <Image src={logo} alt="" width={44} height={44} className="shrink-0 rounded-[13px]" />
      <div className={ride ? 'min-w-0 shrink-0' : 'min-w-0 flex-1'}>
        <div className="text-[15px] leading-[1.3] font-semibold tracking-[-0.3px] text-ink">{gt('powered')}</div>
        <div className="text-[13px] leading-[1.4] text-muted">{eta && <span className="block">{eta}</span>}{children}</div>
      </div>
      {ride && <div aria-hidden="true" className="relative h-9 min-w-0 flex-1 overflow-hidden">
        <div className="absolute inset-x-0 bottom-[5px] h-[2px] bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_7px,transparent_7px_14px)] opacity-25" />
        <div className="ride absolute inset-0 right-8">
          <svg width="34" height="26" viewBox="0 0 34 26" fill="none" className="absolute bottom-[5px] left-0">
            <rect x="2" y="3" width="11" height="10" rx="2.500" fill="#FC8019" />
            <path d="M8 20h13l3-13h-4M3 16h13l3 4" stroke="var(--color-ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="8" cy="21" r="3.600" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2.200" />
            <circle cx="26" cy="21" r="3.600" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2.200" />
          </svg>
        </div>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="var(--color-paper)" className="absolute right-0 bottom-[5px]">
          <path d="M3 11.500 12 4l9 7.500M5.500 10v10.500h13V10M10 20.500V15h4v5.500" stroke="var(--color-coriander)" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>}
    </div>
  );
}
