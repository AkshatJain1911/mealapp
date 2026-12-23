/**
 * Food seen from above, drawn in SVG (no image downloads). Every piece fills a 0 0 100 100 box and is
 * its own <svg>, so the welcome plate can move each one on the compositor. Shared gradients live in
 * <FoodDefs/>, rendered once next to the pieces.
 */
import type { ReactNode } from 'react';

/** Repeatable scatter: same numbers every render. */
function scatter(seed: number, n: number, r: number, cx = 50, cy = 50): { x: number; y: number; a: number; k: number }[] {
  let s = seed * 0x9e3779b1;
  const next = () => { // mulberry32
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: n }, () => {
    const t = next() * Math.PI * 2;
    const d = Math.sqrt(next()) * r;
    return { x: +(cx + Math.cos(t) * d).toFixed(1), y: +(cy + Math.sin(t) * d).toFixed(1), a: Math.round(next() * 180), k: +next().toFixed(2) };
  });
}

/** Light, middle, dark. */
const TONES = {
  rice: ['#FFFFFF', '#F7F2E4', '#D9D0B8'], bread: ['#F8E6BF', '#E8C88E', '#BE8E4C'], puri: ['#FFE3A0', '#EDB455', '#B97722'],
  dosa: ['#F9D58B', '#DE9C40', '#A5611C'], idli: ['#FFFFFF', '#F6F1E6', '#CFC6B2'], vada: ['#E9AF5C', '#BE7429', '#7C420F'],
  dal: ['#FFD863', '#F0AE24', '#C37A0C'], sambar: ['#F2954A', '#D2601E', '#93370B'], palak: ['#7FAE4C', '#4C7F2A', '#2B5315'],
  rajma: ['#C9583A', '#983019', '#5F170A'], chutney: ['#FFFFFF', '#F1EFE2', '#CFCBB4'], green: ['#9CCB5B', '#639A30', '#386417'],
  dahi: ['#FFFFFF', '#FAF7EF', '#DCD6C6'], mustard: ['#F8CF4C', '#DFA31E', '#A96F0C'], kadhi: ['#FFEFAE', '#F5D774', '#D2A73A'],
  dhokla: ['#FFE98A', '#F6CB3F', '#CE9A18'], ragi: ['#8B5A4A', '#5E3429', '#371A13'], bhakri: ['#EFE3CD', '#D3BD98', '#A08660'],
  pesara: ['#C4D67A', '#92AC40', '#5F7A1E'], thepla: ['#F0D275', '#D2A63C', '#96701B'], leaf: ['#8CCB63', '#5BA23B', '#357322'],
  brinjal: ['#D9A765', '#A86D34', '#6A3C17'], fish: ['#E8B77A', '#B97A3C', '#74431A'], red: ['#F2674A', '#CE3A20', '#8A1D0D'],
} as const;
type Tone = keyof typeof TONES;
const g = (t: Tone) => `url(#food-${t})`;

export function FoodDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        {(Object.keys(TONES) as Tone[]).map((t) => (
          <radialGradient key={t} id={`food-${t}`} cx="0.38" cy="0.32" r="0.78">
            <stop offset="0" stopColor={TONES[t][0]} />
            <stop offset="0.52" stopColor={TONES[t][1]} />
            <stop offset="1" stopColor={TONES[t][2]} />
          </radialGradient>
        ))}
        <linearGradient id="food-steel" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.45" stopColor="#D9DAD6" />
          <stop offset="0.62" stopColor="#A9ABA6" />
          <stop offset="1" stopColor="#ECEDEA" />
        </linearGradient>
        <radialGradient id="food-shade">
          <stop offset="0.72" stopColor="#000" stopOpacity="0.55" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="food-plate" cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#34342C" />
          <stop offset="0.55" stopColor="#1A1A14" />
          <stop offset="1" stopColor="#0C0C08" />
        </radialGradient>
      </defs>
    </svg>
  );
}

function Art({ children, shade = 47 }: { children: ReactNode; shade?: number }) {
  return (
    <svg viewBox="0 0 100 100" className="block size-full" overflow="visible" aria-hidden="true">
      {shade > 0 && <circle cx="52" cy="55" r={shade + 4} fill="url(#food-shade)" />}
      {children}
    </svg>
  );
}

// ─── Garnishes ────────────────────────────────────────────────────────────────────────────────

const Coriander = ({ x, y, a = 0, s = 1 }: { x: number; y: number; a?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
    <path d="M0 7C0 3 0 1 0-2" stroke="#3F7A22" strokeWidth="1.2" fill="none" />
    <path d="M0 1C-7 2-8-3-5-5C-6-9-1-10 0-7C1-10 6-9 5-5C8-3 7 2 0 1Z" fill="#5DA334" />
    <path d="M0 0L0-6M0-1L-4-3M0-1L4-3" stroke="#3F7A22" strokeWidth="0.7" />
  </g>
);
const CurryLeaf = ({ x, y, a = 0, s = 1 }: { x: number; y: number; a?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
    <path d="M0-9C5-4 5 4 0 9C-5 4-5-4 0-9Z" fill="#3E7D28" />
    <path d="M0-8V8" stroke="#8CBF62" strokeWidth="0.8" />
  </g>
);
const Tadka = ({ seed, n = 12, r = 28 }: { seed: number; n?: number; r?: number }) => (
  <>{scatter(seed, n, r).map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx="1.7" ry="1.1" transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={i % 4 ? '#3B1F0E' : '#B32A12'} />)}</>
);
const Gloss = () => <path d="M24 42C27 30 36 23 47 21C37 27 31 34 28 44C27 47 23 46 24 42Z" fill="#fff" opacity="0.5" />;

/** A steel katori with something in it. */
export function Katori({ tone, children }: { tone: Tone; children?: ReactNode }) {
  return (
    <Art>
      <circle cx="50" cy="50" r="48" fill="url(#food-steel)" />
      <circle cx="50" cy="50" r="42" fill="#5E605B" />
      <circle cx="50" cy="51" r="40" fill={g(tone)} />
      {children}
      <Gloss />
    </Art>
  );
}

const Beans = ({ seed, fill, n = 14 }: { seed: number; fill: string; n?: number }) => (
  <>
    {scatter(seed, n, 29).map((p, i) => (
      <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.a})`}>
        <ellipse rx="7" ry="4.4" fill={fill} />
        <ellipse cx="-1.5" cy="-1.5" rx="3.4" ry="1.2" fill="#fff" opacity="0.32" />
      </g>
    ))}
  </>
);

// ─── Bowls ────────────────────────────────────────────────────────────────────────────────────

export const Dal = () => (
  <Katori tone="dal"><circle cx="57" cy="57" r="19" fill="#FFE58A" opacity="0.35" /><Tadka seed={3} /><path d="M33 60C42 52 50 66 62 56" stroke="#C6270F" strokeWidth="4" strokeLinecap="round" fill="none" /><Coriander x={64} y={42} a={20} s={1.3} /><Coriander x={42} y={38} a={-40} /></Katori>
);
export const PalakPaneer = () => (
  <Katori tone="palak">
    {[[38, 40, 12], [60, 36, -18], [48, 60, 30], [68, 58, 6]].map(([x, y, a], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
        <rect x="-8" y="-6.5" width="17" height="16" rx="3" fill="#2B5315" opacity="0.5" />
        <rect x="-8.5" y="-8.5" width="17" height="16" rx="3" fill="#FFF7E2" />
        <rect x="-8.5" y="3" width="17" height="4.5" rx="2" fill="#E4CF9F" />
      </g>
    ))}
    <path d="M26 62C36 72 58 78 72 68" stroke="#F3F0DC" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.8" />
  </Katori>
);
export const Rajma = () => <Katori tone="rajma"><Beans seed={8} fill="#7A1E10" /><Coriander x={56} y={48} s={1.5} /></Katori>;
export const Usal = () => <Katori tone="sambar"><Beans seed={21} fill="#9A5A24" n={18} /><Coriander x={46} y={52} s={1.4} /></Katori>;
export const Sambar = () => (
  <Katori tone="sambar">
    <g transform="rotate(-20 40 46)"><rect x="24" y="41" width="32" height="8" rx="4" fill="#6F9A3E" /><rect x="26" y="42.5" width="26" height="2" rx="1" fill="#B8D888" /></g>
    <circle cx="65" cy="60" r="9" fill="#F0823F" /><circle cx="65" cy="60" r="5" fill="#F9B27A" />
    <circle cx="42" cy="68" r="6" fill="#D93A22" /><Tadka seed={5} n={9} /><CurryLeaf x={64} y={38} a={50} s={1.1} />
  </Katori>
);
export const CoconutChutney = () => <Katori tone="chutney"><Tadka seed={11} n={11} r={20} /><CurryLeaf x={56} y={46} a={-35} s={1.3} /><path d="M38 60C42 54 46 60 45 65" stroke="#C6270F" strokeWidth="3.4" strokeLinecap="round" fill="none" /></Katori>;
export const Dahi = () => <Katori tone="dahi"><path d="M34 54C40 40 62 40 64 52C65 62 48 64 48 55C48 50 56 50 56 54" stroke="#DAD2BF" strokeWidth="3" strokeLinecap="round" fill="none" />{scatter(9, 9, 24).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="1.2" fill="#A7512C" />)}</Katori>;
export const Kadhi = () => <Katori tone="kadhi"><Tadka seed={17} n={10} /><CurryLeaf x={42} y={44} a={30} s={1.2} /><path d="M54 62C60 54 66 60 68 54" stroke="#C6270F" strokeWidth="3.6" strokeLinecap="round" fill="none" /></Katori>;
export const Pithla = () => <Katori tone="mustard"><circle cx="44" cy="56" r="17" fill="#FFE07A" opacity="0.45" /><Tadka seed={29} n={14} /><Coriander x={58} y={46} a={15} s={1.5} /><Coriander x={42} y={62} a={-60} s={1.1} /></Katori>;
export const Undhiyu = () => (
  <Katori tone="green">
    {scatter(33, 7, 26).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={6 + p.k * 3} fill={['#7C3F8C', '#D79A45', '#4E8A2A', '#B4692C'][i % 4]} stroke="#00000022" strokeWidth="1.5" />)}
    <Coriander x={54} y={48} s={1.4} />
  </Katori>
);
/** Fish in mustard gravy. */
export const FishCurry = () => (
  <Katori tone="mustard">
    <g transform="rotate(-24 50 52)">
      <path d="M16 52C28 34 58 34 72 50L86 39C84 48 84 56 86 65L72 54C58 70 28 70 16 52Z" fill="#7A4A10" opacity="0.45" transform="translate(1 3)" />
      <path d="M16 52C28 34 58 34 72 50L86 39C84 48 84 56 86 65L72 54C58 70 28 70 16 52Z" fill={g('fish')} />
      <path d="M38 40C35 48 35 56 38 64M48 39C45 48 45 57 48 65M58 41C55 49 55 56 58 62" stroke="#5E3212" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle cx="25" cy="49" r="2.6" fill="#fff" /><circle cx="25" cy="49" r="1.4" fill="#14140F" />
    </g>
    <path d="M58 76C64 72 70 72 74 66" stroke="#4E9A2B" strokeWidth="4" strokeLinecap="round" fill="none" />
    <Tadka seed={41} n={9} r={34} />
  </Katori>
);
export const Pickle = () => <Katori tone="red">{scatter(13, 7, 23).map((p, i) => <rect key={i} x={p.x - 6} y={p.y - 4.5} width="13" height="10" rx="3.5" transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={i % 2 ? '#7A9A2C' : '#E98A2C'} />)}<Tadka seed={14} n={10} /></Katori>;
export const Thecha = () => <Katori tone="green">{scatter(19, 26, 28).map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx="3.8" ry="2.2" transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={i % 3 ? '#4C8424' : '#D7E8A2'} />)}</Katori>;

// ─── On the plate ─────────────────────────────────────────────────────────────────────────────

export function Rice() {
  return (
    <Art shade={42}>
      <path d="M50 6C66 5 74 12 82 22C93 32 95 44 93 56C93 70 84 80 74 88C62 95 48 96 36 92C22 90 12 78 8 66C3 52 6 38 14 26C22 14 34 7 50 6Z" fill={g('rice')} />
      {scatter(7, 78, 39).map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx="3.5" ry="1.35" transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={p.k > 0.45 ? '#FFFFFF' : '#DDD3BC'} />)}
      <Coriander x={50} y={46} s={1.2} a={10} />
    </Art>
  );
}

const Bread = ({ tone, seed, spots, fleck, x = 0, y = 0 }: { tone: Tone; seed: number; spots: string; fleck?: string; x?: number; y?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx="51" cy="54" r="41" fill="#00000040" />
    <path d="M50 9C74 8 91 27 91 50C92 74 73 91 50 91C26 92 9 73 9 50C8 27 27 10 50 9Z" fill={g(tone)} />
    <circle cx="50" cy="50" r="35" fill="none" stroke="#fff" strokeWidth="5" opacity="0.13" />
    {scatter(seed, 30, 35).map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx={1 + p.k * p.k * 4.6} ry={0.9 + p.k * p.k * 3} transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={spots} opacity={0.2 + p.k * 0.34} />)}
    {fleck && scatter(seed + 4, 26, 36).map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx="2.2" ry="1.1" transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={fleck} />)}
  </g>
);
export const Phulka = () => <Art shade={0}><Bread tone="bread" seed={5} spots="#8A5522" x={7} y={-6} /><Bread tone="bread" seed={12} spots="#8A5522" x={-4} y={4} /></Art>;
export const Bhakri = () => <Art shade={0}><Bread tone="bhakri" seed={25} spots="#7A5F3C" /><path d="M22 42C34 38 40 46 52 42M56 66C64 62 70 66 78 60M36 72C42 68 46 74 52 72" stroke="#9B8159" strokeWidth="1.4" fill="none" /></Art>;
export const Thepla = () => <Art shade={0}><Bread tone="thepla" seed={31} spots="#8E5E14" fleck="#4F8A2A" x={6} y={-6} /><Bread tone="thepla" seed={37} spots="#8E5E14" fleck="#4F8A2A" x={-4} y={4} /></Art>;

export const Luchi = () => (
  <Art shade={0}>
    {[[61, 34, 4], [35, 52, 8], [62, 67, 15]].map(([x, y, s], i) => (
      <g key={i} transform={`translate(${x! - 50} ${y! - 50})`}>
        <circle cx="51" cy="54" r="31" fill="#00000045" />
        <path d="M50 19C68 18 81 33 81 50C82 68 68 81 50 81C32 82 19 68 19 50C18 32 32 20 50 19Z" fill={g('puri')} />
        <circle cx="50" cy="50" r="26.5" fill="none" stroke="#A9651A" strokeWidth="1.2" opacity="0.35" />
        {scatter(s!, 13, 24).map((p, k) => <g key={k}><circle cx={p.x} cy={p.y} r={1.6 + p.k * 3.4} fill="#C98424" opacity="0.4" /><circle cx={p.x - 0.8} cy={p.y - 0.9} r={1 + p.k * 2.2} fill="#FFEBB8" opacity="0.75" /></g>)}
      </g>
    ))}
  </Art>
);

export const Idli = () => (
  <Art shade={0}>
    {[[50, 28, 2], [27, 66, 6], [72, 67, 9]].map(([x, y, s], i) => (
      <g key={i}>
        <circle cx={x! + 1} cy={y! + 4} r="26" fill="#00000045" />
        <circle cx={x} cy={y} r="26" fill={g('idli')} />
        <circle cx={x} cy={y} r="19" fill="#fff" opacity="0.5" />
        {scatter(s!, 22, 21, x, y).map((p, k) => <circle key={k} cx={p.x} cy={p.y} r="0.55" fill="#D8CFBC" />)}
        <path d={`M${x! - 17} ${y! - 5}C${x! - 14} ${y! - 15} ${x! - 5} ${y! - 19} ${x! + 3} ${y! - 18}`} stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
      </g>
    ))}
  </Art>
);
export const Vada = () => (
  <Art shade={44}>
    <circle cx="50" cy="50" r="45" fill={g('vada')} />
    {scatter(23, 34, 42).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={1.5 + p.k * 3} fill={p.k > 0.5 ? '#8A4A14' : '#F0BC70'} opacity="0.55" />)}
    <circle cx="50" cy="50" r="13" fill="#4A2408" /><circle cx="51" cy="52" r="11" fill="#2A1404" />
    <path d="M20 40C24 26 36 17 48 15C38 22 30 30 27 42Z" fill="#fff" opacity="0.32" />
  </Art>
);

/** A crisp dosa, rolled. */
export const Dosa = () => (
  <Art shade={0}>
    <path d="M4 58L88 26C96 24 99 33 95 42L18 82C6 86 0 66 4 58Z" fill="#00000045" transform="translate(1 5)" />
    <path d="M4 56L86 22C96 20 100 31 96 40L18 80C6 84 0 64 4 56Z" fill={g('dosa')} />
    <path d="M10 62L88 29" stroke="#FFE6AE" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
    {scatter(51, 26, 34, 50, 51).filter((p) => Math.abs(p.y - (74 - p.x * 0.45)) < 13).map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx="3.4" ry="1.7" transform={`rotate(-22 ${p.x} ${p.y})`} fill="#8E4B12" opacity="0.5" />)}
    <ellipse cx="11" cy="69" rx="7" ry="13" transform="rotate(-20 11 69)" fill="#8E4B12" /><ellipse cx="11" cy="69" rx="4" ry="9" transform="rotate(-20 11 69)" fill="#F3C36F" />
  </Art>
);
/** Moong dosa, folded over. */
export const Pesarattu = () => (
  <Art shade={0}>
    <path d="M6 70C4 34 30 8 62 10C84 12 96 24 96 34L20 88C12 90 7 82 6 70Z" fill="#00000045" transform="translate(2 4)" />
    <path d="M6 70C4 34 30 8 62 10C84 12 96 24 96 34L20 88C12 90 7 82 6 70Z" fill={g('pesara')} />
    <path d="M20 88L96 34" stroke="#D7E59B" strokeWidth="3.5" strokeLinecap="round" />
    {scatter(61, 24, 32, 44, 46).map((p, i) => <ellipse key={i} cx={p.x} cy={p.y} rx={2 + p.k * 3} ry="1.7" transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={i % 3 ? '#5E7A1C' : '#E9B7C9'} opacity="0.75" />)}
  </Art>
);
export const Dhokla = () => (
  <Art shade={0}>
    {[[8, 12], [52, 8], [10, 54], [54, 52]].map(([x, y], i) => (
      <g key={i} transform={`rotate(${[-4, 3, 2, -3][i]} ${x! + 19} ${y! + 19})`}>
        <rect x={x! + 1} y={y! + 5} width="39" height="38" rx="6" fill="#00000045" />
        <rect x={x} y={y} width="39" height="40" rx="6" fill="#C48C14" />
        <rect x={x} y={y} width="39" height="36" rx="6" fill={g('dhokla')} />
        {scatter(70 + i, 14, 15, x! + 19, y! + 18).map((p, k) => <circle key={k} cx={p.x} cy={p.y} r={k % 3 ? 0.9 : 1.6} fill={k % 3 ? '#D09A1C' : '#33200E'} />)}
        <Coriander x={x! + 18 + (i % 2) * 5} y={y! + 20} a={i * 50} s={1.1} />
      </g>
    ))}
  </Art>
);
export const BegunBhaja = () => (
  <Art shade={0}>
    {[[38, 36, 80], [62, 62, 90]].map(([x, y, s], i) => (
      <g key={i}>
        <circle cx={x! + 1} cy={y! + 4} r="33" fill="#00000045" />
        <circle cx={x} cy={y} r="33" fill="#3B1D47" /><circle cx={x} cy={y} r="29" fill={g('brinjal')} />
        {scatter(s!, 24, 24, x, y).map((p, k) => <ellipse key={k} cx={p.x} cy={p.y} rx="2" ry="1.1" transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={k % 3 ? '#F3D9A0' : '#5E3212'} />)}
      </g>
    ))}
  </Art>
);
/** Ragi mudde: a smooth ball of ragi. */
export const RagiMudde = () => <Art shade={44}><circle cx="50" cy="50" r="45" fill={g('ragi')} /><path d="M20 42C24 26 38 16 52 15C40 23 31 32 28 46C27 50 19 49 20 42Z" fill="#fff" opacity="0.28" />{scatter(95, 24, 38).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="0.9" fill="#A97766" opacity="0.7" />)}</Art>;

export const Salad = () => (
  <Art shade={0}>
    {[[34, 34], [62, 26]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="21" fill="#5C9A3A" /><circle cx={x} cy={y} r="18" fill="#DDF0BE" />{scatter(100 + i, 9, 10, x, y).map((p, k) => <ellipse key={k} cx={p.x} cy={p.y} rx="2" ry="1" transform={`rotate(${p.a} ${p.x} ${p.y})`} fill="#fff" />)}</g>)}
    <circle cx="66" cy="62" r="22" fill="#D93420" /><circle cx="66" cy="62" r="18" fill="#F4694C" />
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="66" cy="52" rx="4" ry="6" transform={`rotate(${a} 66 62)`} fill="#FFB38A" />)}
    <circle cx="32" cy="70" r="17" fill="none" stroke="#B84A7C" strokeWidth="4" /><circle cx="32" cy="70" r="10" fill="none" stroke="#E3A3C2" strokeWidth="3.4" />
  </Art>
);
export const Lemon = () => (
  <Art shade={0}>
    <circle cx="51" cy="54" r="42" fill="#00000035" /><circle cx="50" cy="50" r="42" fill="#EFC72C" /><circle cx="50" cy="50" r="37" fill="#FFF6C8" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M50 46L41 22C46 17 54 17 59 22Z" fill="#F9DE55" transform={`rotate(${a} 50 50)`} />)}
  </Art>
);
/** Banana leaf, laid over the plate. */
export const BananaLeaf = () => (
  <Art shade={0}>
    <circle cx="50" cy="50" r="50" fill={g('leaf')} />
    {/* Side veins, kept inside the circle: each ends where the leaf does. */}
    {Array.from({ length: 12 }, (_, i) => 8 + i * 7).map((x) => {
      const h = +(Math.sqrt(48 ** 2 - (Math.min(x + 7, 97) - 50) ** 2)).toFixed(1);
      return <path key={x} d={`M${x} 50Q${x + 5} ${50 - h * 0.5} ${x + 7} ${50 - h}M${x} 50Q${x + 5} ${50 + h * 0.5} ${x + 7} ${50 + h}`} stroke="#357322" strokeWidth="0.6" fill="none" opacity="0.45" />;
    })}
    <path d="M0 50H100" stroke="#C4E59A" strokeWidth="2.2" />
  </Art>
);

// ─── Loose spices around the plate ─────────────────────────────────────────────────────────────

export const Chilli = () => <Art shade={0}><path d="M18 22C40 24 74 44 86 84C60 78 26 56 18 22Z" fill="#00000030" transform="translate(3 5)" /><path d="M18 22C40 24 74 44 86 84C60 78 26 56 18 22Z" fill={g('red')} /><path d="M28 30C46 36 62 50 70 62" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.4" fill="none" /><path d="M20 25C14 22 10 16 8 8" stroke="#4F8A2A" strokeWidth="6" strokeLinecap="round" fill="none" /></Art>;
export const LeafSprig = () => <Art shade={0}><path d="M12 88C34 66 60 40 84 12" stroke="#4F8A2A" strokeWidth="2.4" fill="none" />{[[26, 62, -10], [40, 78, 100], [44, 44, -10], [60, 60, 100], [64, 26, -8], [78, 40, 98], [84, 12, 45]].map(([x, y, a], i) => <CurryLeaf key={i} x={x!} y={y!} a={a} s={1.5} />)}</Art>;
export const StarAnise = () => <Art shade={0}>{Array.from({ length: 8 }, (_, i) => <g key={i} transform={`rotate(${i * 45} 50 50)`}><path d="M50 50C42 36 43 18 50 7C57 18 58 36 50 50Z" fill="#7A4218" /><ellipse cx="50" cy="26" rx="3" ry="6.4" fill="#C98A45" /></g>)}<circle cx="50" cy="50" r="6" fill="#4E260B" /></Art>;
