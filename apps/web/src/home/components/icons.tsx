/** Home's line icons, one path each. */
const PATHS = {
  arrow: 'M5 12h13M12 5l7 7-7 7',
  swap: 'M4 8h14m0 0-4-4m4 4-4 4M20 16H6m0 0 4-4m-4 4 4 4',
  book: 'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zm0 0v13',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm5-2 4.500 4.500',
  home: 'M4 11 12 4l8 7v7.500a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500zM10 20v-5h4v5',
  week: 'M7 5h10a3.500 3.500 0 0 1 3.500 3.500V17a3.500 3.500 0 0 1-3.500 3.500H7A3.500 3.500 0 0 1 3.500 17V8.500A3.500 3.500 0 0 1 7 5zM3.500 10.500h17M8 3v4M16 3v4',
  basket: 'M3.500 10h17l-1.700 8.300a2.200 2.200 0 0 1-2.200 1.700H7.400a2.200 2.200 0 0 1-2.200-1.700zM8 10l3-6M16 10l-3-6',
  heart: 'M12 20.300S3.500 15.500 3.500 9.400A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.700c0 6.100-8.500 10.900-8.500 10.900z',
  tick: 'm4 12.500 5.500 5.500L20 7',
  send: 'M21 3 10 14M21 3l-7 18-4-7-7-4z',
} as const;

export const Icon = ({ name, size = 22 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <path d={PATHS[name]} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
