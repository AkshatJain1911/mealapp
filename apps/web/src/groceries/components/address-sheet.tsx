'use client';

import { useEffect, useState } from 'react';
import { gt } from '@/i18n/groceries';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import { disconnectInstamart, instamartAddresses, setInstamartAddress } from '../store/instamart';
import { StoreNeeds, type StoreAddress } from '../store/types';

type Found = { addresses: readonly StoreAddress[]; use: string | null };

/** Which of the user's Swiggy addresses to deliver to. They are read when the sheet opens and never kept. */
export function AddressSheet({ known, onPicked, onSignedOut, onClose }: {
  /** Already sent with "pick an address": no need to ask again. */
  known: readonly StoreAddress[] | null;
  onPicked: () => void;
  onSignedOut: () => void;
  onClose: () => void;
}) {
  const [found, setFound] = useState<Found | null>(known ? { addresses: known, use: null } : null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (known) return;
    const ac = new AbortController();
    instamartAddresses(ac.signal).then(setFound, (e: unknown) => {
      if (ac.signal.aborted) return;
      if (e instanceof StoreNeeds) onSignedOut();
      else setFailed(true);
    });
    return () => ac.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (id: string) => {
    if (busy) return;
    setBusy(true);
    setInstamartAddress(id).then(onPicked, () => { setFailed(true); setBusy(false); });
  };
  const note = failed ? 'address.failed' : found && !found.addresses.length ? 'address.none' : 'address.note';

  return (
    <Sheet
      label={gt('address.title')}
      onClose={onClose}
      className="flex max-h-[min(740px,calc(100%-24px))] flex-col rounded-t-[34px] bg-sheet px-5 pt-[22px]"
      style={{ paddingBottom: 'calc(18px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex shrink-0 items-start gap-3">
            <div className="flex-1 basis-0">
              <h2 className="m-0 text-[25px] leading-[1.15] font-extrabold tracking-[-0.9px]">{gt('address.title')}</h2>
              <p role={failed ? 'alert' : undefined} className="mt-[5px] mb-0 text-[14px] leading-[1.4] text-muted">{gt(note)}</p>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <div className="gr-scroll mt-4 flex min-h-[74px] flex-col gap-[7px] overflow-y-auto overscroll-contain">
            {!found && !failed && [0, 1].map((n) => <div key={n} className="h-[74px] shrink-0 rounded-[24px] bg-dim" />)}
            {found?.addresses.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => choose(a.id)}
                disabled={busy}
                aria-pressed={a.id === found.use}
                className={`min-h-[74px] w-full shrink-0 rounded-[24px] border-0 px-[18px] py-[13px] text-left ${a.id === found.use ? 'daylight bg-white text-ink' : 'bg-card text-ink'}`}
              >
                <span className="block text-[16px] font-bold tracking-[-0.3px]">{a.label}</span>
                <span className="mt-[2px] line-clamp-2 text-[13px] leading-[1.35] text-muted">{a.line}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => { void disconnectInstamart().then(onSignedOut); }}
            className="mt-2 h-12 w-full shrink-0 border-0 bg-transparent text-[15px] font-bold text-soft"
          >
            {gt('address.sign_out')}
          </button>
        </>
      )}
    </Sheet>
  );
}
