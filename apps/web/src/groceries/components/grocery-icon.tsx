/**
 * The food icons from design/groceries-reference.html, shape for shape. The reference builds each one
 * from four primitives (circle, ellipse, filled path, stroked path) on a 48×48 grid; so does this.
 * Decorative: always aria-hidden. Used for items that have no photo (grocery-photos.ts).
 */
import type { CSSProperties } from 'react';
import { GROCERY_PHOTOS } from '../grocery-photos';

type Shape =
  | ['c', number, number, number, string]
  | ['e', number, number, number, number, string, number?]
  | ['p', string, string]
  | ['l', string, string, number];

const c = (x: number, y: number, r: number, f: string): Shape => ['c', x, y, r, f];
const e = (x: number, y: number, a: number, b: number, f: string, t?: number): Shape => ['e', x, y, a, b, f, t];
const p = (d: string, f: string): Shape => ['p', d, f];
const l = (d: string, s: string, w: number): Shape => ['l', d, s, w];

const packet = (food: string, dot: string, band: string): Shape[] => [
  p('M11 8h26l-1.500 4 1.500 28.500q-13 2-26 0L12.500 12z', '#FFFFFF'),
  p('M12.500 12h23l.4 6H12.100z', band),
  c(24, 29, 8.5, food),
  c(21, 27, 1.5, dot),
  c(27, 28.5, 1.5, dot),
  c(23.5, 33, 1.5, dot),
];

const leaves = (a: string, b: string): Shape[] => [
  l('M24 42V24M24 42 15 25M24 42l9-17', '#A9CF8E', 3),
  e(13, 18, 6.5, 10, a, -28),
  e(35, 18, 6.5, 10, a, 28),
  e(24, 15, 7.5, 11, b, 0),
  l('M24 9v13M13.500 14l3 9M34.500 14l-3 9', '#CFE6BC', 1.4),
];

export const ICONS = {
  potato: [e(17, 29, 11, 9, '#C99B5F', -15), e(32, 27, 10, 8, '#DDB171', 25), e(25, 17, 9, 7, '#D3A566', 0), c(14, 28, 1, '#8A6030'), c(20, 32, 1, '#8A6030'), c(33, 25, 1, '#8A6030'), c(26, 16, 1, '#8A6030')],
  onion: [p('M24 8c1 5 13 8 13 20a13 12 0 0 1-26 0C11 16 23 13 24 8z', '#B8486A'), l('M24 14c-5 6-7 12-6 23M24 14c5 6 7 12 6 23', '#D98AA0', 1.8)],
  tomato: [c(24, 27, 14, '#E4553A'), p('M24 17l-8-2 5-2-1-5 4 3 4-3-1 5 5 2z', '#5F9444'), e(17, 24, 2, 4, '#F28A70', 25)],
  gobhi: [e(12, 31, 7, 11, '#7FB069', -25), e(36, 31, 7, 11, '#7FB069', 25), c(17, 22, 7, '#FBF5E3'), c(31, 22, 7, '#FBF5E3'), c(24, 17, 8, '#FFFBEF'), c(24, 28, 9, '#F5ECD2')],
  methi: leaves('#5E8C3E', '#74A552'),
  sarson: leaves('#3F6B2E', '#4F7F3A'),
  palak: leaves('#4A7A35', '#5E9446'),
  cabbage: [c(24, 25, 15, '#A9CF8E'), c(24, 26, 11, '#CFE6BC'), l('M24 37V18M24 28l-7-6M24 28l7-6M24 34l-9-3M24 34l9-3', '#8DB873', 1.8)],
  matar: [p('M7 30C13 15 30 9 41 13 38 28 22 38 7 30z', '#7FB069'), c(17, 27, 4.2, '#A9CF8E'), c(25, 22.5, 4.4, '#A9CF8E'), c(33, 18, 3.8, '#A9CF8E')],
  fruit: [c(17, 28, 11, '#EE9A3A'), c(33, 28, 10, '#B9D67E'), c(17, 28, 1.6, '#C9741F'), l('M33 18c0-4 2-6 5-7', '#5F9444', 2.4)],
  carrot: [p('M16 17c5-4 11-2 13 3 1 6-9 18-20 22 0-10 2-20 7-25z', '#EE8238'), l('M27 17 38 8M27 17l3-11M27 17l13 1', '#5F9444', 3), l('M15 25l4 2M13 32l4 2', '#C9621F', 1.8)],
  herbs: [l('M15 42 18 18M24 42V16M33 42l-3-24', '#A9CF8E', 2.6), c(14, 14, 5, '#5E8C3E'), c(20, 11, 5, '#74A552'), c(27, 11, 5, '#5E8C3E'), c(33, 15, 5, '#74A552'), e(35, 33, 6, 4, '#D8BB85', -20), p('M8 26c5 1 7 5 6 13-5-2-8-7-6-13z', '#5F9444')],
  sprouts: [p('M9 24h30c0 10-6 16-15 16S9 34 9 24z', '#FFFFFF'), c(16, 22, 4, '#A9B85C'), c(24, 20, 4.5, '#BFCB78'), c(32, 22, 4, '#A9B85C'), l('M16 18c-2-3 0-6 3-6M24 15c0-4 3-6 6-5M32 18c3-2 4-5 2-8', '#F6EFDC', 2.4)],
  milk: [p('M15 17 19 8h10l4 9v24H15z', '#FFFFFF'), p('M15 24h18v9H15z', '#86B4EA'), l('M15 17h18', '#C5D9F2', 2)],
  dahi: [p('M11 17h26l-3 23H14z', '#FFFFFF'), p('M9 12h30v6H9z', '#86B4EA'), c(24, 29, 5, '#E2ECF8')],
  paneer: [p('M8 22 26 14l14 6-18 9z', '#FFFDF5'), p('M8 22l14 7v11L8 32z', '#EFE6CC'), p('M22 29l18-9v11L22 40z', '#F7F0DC')],
  atta: packet('#E9CF9F', '#C9A56A', '#D9A05A'),
  rice: packet('#FBF9F1', '#D9D2BA', '#8CCB76'),
  toor: packet('#EDB72F', '#C98F1A', '#E4553A'),
  masoor: packet('#E08A3C', '#B9621F', '#F29B6C'),
  moong: packet('#F0D568', '#C7A93A', '#8CCB76'),
  rajma: packet('#8E3B2A', '#C9694E', '#C94F2B'),
  besan: packet('#E8C35A', '#D0A53A', '#EE9A3A'),
  poha: packet('#F6EFD8', '#DDD0A8', '#86B4EA'),
  rava: packet('#F4E8C4', '#D9C48E', '#F6C453'),
  makki: packet('#F2C93A', '#CFA21F', '#7FB069'),
  sattu: packet('#D5AC6E', '#A97A3E', '#B98544'),
  soya: packet('#C99B6A', '#9A6B3E', '#6FA24A'),
  makhana: packet('#F6EFDC', '#C99B5A', '#DCD2F0'),
  peanut: packet('#C98A4C', '#8A5426', '#F29B6C'),
  chana: packet('#B98B52', '#7A4A2E', '#F6C453'),
  noodle: packet('#EFCB63', '#D0A02E', '#E4553A'),
  // Not in the reference: its list is a veg household's.
  okra: [p('M10 38C14 26 24 14 36 11 35 23 25 35 10 38z', '#74A552'), l('M14 35C19 26 26 18 34 14', '#A9CF8E', 1.8), l('M36 11l4-4', '#5F9444', 4)],
  brinjal: [e(21, 29, 11, 14, '#6B3F82', 35), e(17, 28, 2.5, 6, '#9468AC', 35), p('M25 17l9-6 5 7-6 7z', '#5F9444'), l('M35 13l5-6', '#5F9444', 3.4)],
  egg: [e(17, 27, 9, 12, '#F3E3CC', -8), e(32, 28, 9, 12, '#FFFBF2', 8), e(29, 23, 2, 4, '#FFFFFF', 20)],
  chicken: [e(20, 21, 13, 11, '#EFA98C', 35), e(16, 17, 4, 3, '#F8CDB9', 35), l('M29 30l8 8', '#FFFBF2', 5), c(39, 37, 3.4, '#FFFBF2'), c(36, 40, 3.4, '#FFFBF2')],
  fish: [e(21, 25, 14, 8.5, '#8FB4CF'), p('M32 25l10-8v16z', '#6F98B6'), c(13, 23, 1.6, '#14140F'), l('M20 19c3 4 3 8 0 12M26 20c2 3 2 7 0 10', '#C5D9F2', 1.6)],
  basic: packet('#D9A05A', '#A9702E', '#FAD2BC'),
} satisfies Record<string, Shape[]>;

export type IconId = keyof typeof ICONS;

function draw(s: Shape, k: number) {
  switch (s[0]) {
    case 'c':
      return <circle key={k} cx={s[1]} cy={s[2]} r={s[3]} fill={s[4]} />;
    case 'e':
      return <ellipse key={k} cx={s[1]} cy={s[2]} rx={s[3]} ry={s[4]} fill={s[5]} transform={`rotate(${s[6] ?? 0} ${s[1]} ${s[2]})`} />;
    case 'p':
      return <path key={k} d={s[1]} fill={s[2]} />;
    case 'l':
      return <path key={k} d={s[1]} fill="none" stroke={s[2]} strokeWidth={s[3]} strokeLinecap="round" strokeLinejoin="round" />;
  }
}

/** One item: its photo when there is one, else its icon on a tinted tile. `size` and `radius` come from where it sits (row 46/16, cart 44/15). */
export function GroceryIcon({ id, icon, size, radius, tint, className, style }: {
  id: string;
  icon: IconId;
  size: number;
  radius: number;
  tint: string;
  className?: string;
  style?: CSSProperties;
}) {
  const photo = GROCERY_PHOTOS[id];
  if (photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- already the size it is shown at
      <img src={photo.src} alt="" width={size} height={size} loading="lazy" decoding="async" draggable={false} className={`block shrink-0 ${className ?? ''}`} style={{ width: size, height: size, borderRadius: radius, ...style }} />
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={`block shrink-0 ${className ?? ''}`}
      style={{ borderRadius: radius, background: `var(--tile, ${tint})`, ...style }}
    >
      {ICONS[icon].map(draw)}
    </svg>
  );
}
