import Link from 'next/link';

export type Tab = 'today' | 'week' | 'groceries';

const TABS: readonly { id: Tab; href: string; label: string; icon: React.ReactNode }[] = [
  {
    id: 'today',
    href: '/',
    label: 'Today',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" stroke="#14140F" strokeWidth="2" />
        <circle cx="12" cy="12" r="4.5" fill="#14140F" />
      </svg>
    ),
  },
  {
    id: 'week',
    href: '/plan',
    label: 'Week',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4" stroke="#14140F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'groceries',
    href: '/groceries',
    label: 'Groceries',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 8h14l1 12H4zM8.5 8V7a3.5 3.5 0 0 1 7 0v1" stroke="#14140F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

/**
 * Today, Week, Groceries. On Today it stands alone with rounded corners (88 px). On Week and
 * Groceries it continues the white total bar above it (78 px, square top). The home indicator's
 * safe area is added below. The active tab is green and marked aria-current.
 */
export function BottomBar({ active, joined = false }: { active: Tab; joined?: boolean }) {
  return (
    <nav
      aria-label="Main"
      className={`box-border grid shrink-0 grid-cols-[1fr_1fr_1.2fr] gap-1 bg-white px-5 ${joined ? 'pt-[2px]' : 'rounded-t-[30px] pt-[10px]'}`}
      style={{ height: `calc(${joined ? 78 : 88}px + env(safe-area-inset-bottom))`, paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}
    >
      {TABS.map((t) => {
        const on = t.id === active;
        return (
          <Link
            key={t.id}
            href={t.href}
            aria-current={on ? 'page' : undefined}
            className="flex items-center justify-center gap-2 rounded-[24px] text-[14px] font-bold text-[#14140F] no-underline"
            style={{ background: on ? '#B8E0A8' : 'transparent' }}
          >
            {t.icon}
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
