import type { ReactNode } from 'react';

/** Design size of the phone, in CSS px, before the carousel scales it to fit the screen. */
export const FRAME_W = 268;
export const FRAME_H = 556;

/** A plain phone outline for the feature mocks: ink bezel, rounded screen, a pill for the camera. */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative rounded-[40px] bg-ink p-[5px]" style={{ width: FRAME_W, height: FRAME_H }}>
      <div className="relative h-full w-full overflow-hidden rounded-[35px]">
        {children}
        <div className="absolute top-2 left-1/2 h-[18px] w-[72px] -translate-x-1/2 rounded-full bg-ink" />
      </div>
    </div>
  );
}
