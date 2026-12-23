/** The round white back arrow of Your week, Groceries and Next week (46 px, from the v3 references). */
export function BackArrow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex size-[46px] shrink-0 items-center justify-center rounded-full border-0 bg-card">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M19 12H5M12 19l-7-7 7-7" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
