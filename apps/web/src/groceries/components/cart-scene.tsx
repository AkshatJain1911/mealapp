'use client';

import { useEffect, useRef } from 'react';
import { CartWorld, ballRadius, type Ball, type Basket } from '../cart-physics';
import { GROCERY_PHOTOS } from '../grocery-photos';
import type { GroceryItem } from '../types';
import { GroceryIcon } from './grocery-icon';

const LIME = '#CDF56A';
/** Behind the drawn packets, which are white: taken in turn, so a cart of them isn't all one colour. */
const PACKETS = ['#E8AE34', '#4FA86B', '#D9603A', '#5B8FD6', '#B04A7D'];
const CONFETTI = [LIME, '#FC8019', '#E8AE34', '#F6F4EC', '#4FA86B', '#D9467A'];
/** The cart rolls in, then things start to fall, faster and faster. */
const ROLL_IN = 0.75;
const GAP_FIRST = 0.17;
const GAP_LAST = 0.07;
const LEAVE = 0.72;

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

interface Bit { x: number; y: number; vx: number; vy: number; life: number; full: number; size: number; colour: string; angle: number; spin: number; paper: boolean }
interface Sprite { img: CanvasImageSource; colour: string }

export interface CartSceneProps {
  /** Everything being sent, for the size of things and their pictures. */
  items: readonly GroceryItem[];
  /** What the store has confirmed so far, in order. Each one falls in. */
  added: readonly string[];
  /** Nothing more is coming. */
  finished: boolean;
  /** It all went in: the cart hops, with confetti. Not when the store stopped halfway. */
  cheer: boolean;
  /** Drives off to the right, then calls onGone. */
  leaving: boolean;
  /** How many have landed. */
  onLand: (n: number) => void;
  /** Everything has landed; the cart hops as this is called. */
  onFull: () => void;
  onGone: () => void;
}

/** The cart, filling up. One canvas: a few dozen moving photos would be too much for the page itself. */
export function CartScene(props: CartSceneProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawn = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  useEffect(() => {
    live.current = props;
  });

  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) {
      // No canvas to draw on: straight to the receipt.
      live.current.onFull();
      return;
    }
    // Sized once, so nothing in the cart moves when the receipt below grows. `fit` makes it smaller instead.
    const W = el.parentElement!.clientWidth;
    const H = Math.max(190, el.parentElement!.clientHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = W * dpr;
    el.height = H * dpr;
    el.style.width = `${W}px`;
    el.style.height = `${H}px`;

    // ─── The cart's shape ───
    const wheel = clamp(H * 0.04, 9, 14);
    const floor = H - 16;
    const wide = Math.min(W * 0.72, 300);
    const tall = Math.min(H * 0.44, 178);
    const bottom = floor - wheel * 2 - clamp(H * 0.06, 12, 24);
    const mid = W / 2 + 12;
    const k: Basket = { left: mid - wide / 2, right: mid + wide / 2, top: bottom - tall, bottom, insetLeft: wide * 0.05, insetRight: wide * 0.15 };
    const wheels = [k.left + k.insetLeft + wide * 0.1, k.right - k.insetRight - wide * 0.08];

    const world = new CartWorld(k);
    const r = ballRadius(k, live.current.items.length);
    // Not all one size: a cabbage next to a lemon. Same area in all, so the heap comes out as high.
    const sizeOf = (n: number) => r * (0.84 + ((n * 0.618) % 1) * 0.32);
    const sprites = loadSprites(live.current.items, r * dpr * 2.32, drawn.current!);
    let bits: Bit[] = [];
    let dropped = 0;
    let landed = 0;
    let since = 0;
    let quiet = 0;
    let t = 0;
    let full = false;
    let leftAt = 0;
    let gone = false;
    /** The cart on its springs: how far down it is pushed, and how it leans. */
    let dip = 0;
    let dipV = 0;
    let lean = 0;
    let leanV = 0;
    let flash = 0;

    const burst = (x: number, y: number, n: number, colour: string, speed: number) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * (0.1 + Math.random() * 0.8);
        const v = speed * (0.4 + Math.random() * 0.8);
        const life = 0.35 + Math.random() * 0.3;
        bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, full: life, size: 1.5 + Math.random() * 2.5, colour, angle: 0, spin: 0, paper: false });
      }
    };
    const confetti = () => {
      for (let i = 0; i < 120; i++) {
        const side = i % 2 ? 1 : -1;
        const a = -Math.PI / 2 + side * (Math.random() * 0.85 - 0.35);
        const v = 380 + Math.random() * 520;
        const life = 1.3 + Math.random() * 0.9;
        bits.push({ x: mid + side * wide * 0.42, y: k.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, full: life, size: 4 + Math.random() * 5, colour: CONFETTI[i % CONFETTI.length]!, angle: Math.random() * 6, spin: (Math.random() - 0.5) * 16, paper: true });
      }
    };

    const update = (dt: number) => {
      const p = live.current;
      t += dt;
      since += dt;
      // The next thing falls in: from anywhere above the basket, quicker as it goes on, a little thrown.
      const gap = GAP_FIRST + (GAP_LAST - GAP_FIRST) * Math.min(1, dropped / 12);
      if (t > ROLL_IN && dropped < p.added.length && since > gap) {
        since = 0;
        const room = k.right - k.left - 2 * r;
        const x = k.left + r + room * ((dropped * 0.618 + 0.3) % 1);
        world.drop(p.added[dropped]!, x, -r - 10, sizeOf(dropped), (mid - x) * 0.5 + (Math.random() - 0.5) * 180, (Math.random() - 0.5) * 16);
        dropped++;
      }
      for (const { ball, speed } of world.advance(dt)) {
        landed++;
        const hard = clamp(speed / 1500, 0.15, 1);
        dipV += 90 * hard;
        leanV += ((ball.x - mid) / wide) * 1.1 * hard;
        flash = Math.max(flash, hard);
        burst(ball.x, ball.y + ball.r * 0.6, 7, sprites.get(ball.id)?.colour ?? LIME, 260 * hard + 60);
        p.onLand(landed);
      }
      dipV += (-dip * 420 - dipV * 17) * dt;
      dip += dipV * dt;
      leanV += (-lean * 260 - leanV * 13) * dt;
      lean += leanV * dt;
      flash = Math.max(0, flash - dt * 3.2);
      for (const b of bits) {
        b.vy += (b.paper ? 620 : 900) * dt;
        if (b.paper) b.vx *= 1 - 1.4 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.spin * dt;
        b.life -= dt;
      }
      bits = bits.filter((b) => b.life > 0);

      if (!full && p.finished && dropped >= p.added.length && landed >= dropped && t > ROLL_IN) {
        quiet = world.speed() < 120 ? quiet + dt : quiet;
        if (quiet > 0.14 || since > 1.3) {
          full = true;
          if (landed && p.cheer) {
            // Full: everything jumps, and so does the cart.
            world.hop(430, Math.random);
            dipV = -330;
            confetti();
            navigator.vibrate?.([14, 40, 26]);
          }
          p.onFull();
        }
      }
      if (p.leaving && !leftAt) leftAt = t;
      if (leftAt && t - leftAt > LEAVE && !gone) {
        gone = true;
        p.onGone();
      }
    };

    /** How far the cart is from its place, and its tilt: rolling in, on its springs, driving off. */
    const pose = () => {
      const inn = clamp(t / ROLL_IN, 0, 1);
      const s = 1.4;
      const back = 1 + (s + 1) * (inn - 1) ** 3 + s * (inn - 1) ** 2;
      let x = (back - 1) * (W * 0.95);
      let tilt = lean * 0.12 + (inn < 1 ? (1 - inn) * -0.07 : 0);
      let speed = inn < 1 ? 1 - inn : 0;
      if (leftAt) {
        const u = clamp((t - leftAt) / LEAVE, 0, 1);
        const wind = Math.sin(Math.min(1, u / 0.32) * Math.PI) * -20;
        const go = Math.max(0, (u - 0.22) / 0.78);
        x += wind + go ** 2.4 * W * 1.25;
        tilt += -0.13 * Math.sin(Math.min(1, go * 1.5) * Math.PI * 0.6);
        speed = go;
      }
      return { x, y: Math.max(-40, dip), tilt, speed };
    };

    const ballAt = (b: Ball) => {
      const s = sprites.get(b.id);
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.angle);
      if (s) g.drawImage(s.img, -b.r, -b.r, b.r * 2, b.r * 2);
      g.restore();
    };

    const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
    const grid = (alpha: number, thick: number) => {
      g.strokeStyle = `rgb(240 243 232 / ${alpha})`;
      g.lineWidth = thick;
      g.beginPath();
      const cols = 9;
      for (let i = 0; i <= cols; i++) {
        g.moveTo(lerp(k.left, k.right, i / cols), k.top);
        g.lineTo(lerp(k.left + k.insetLeft, k.right - k.insetRight, i / cols), k.bottom);
      }
      for (let i = 1; i <= 4; i++) {
        const u = i / 4;
        g.moveTo(k.left + k.insetLeft * u, lerp(k.top, k.bottom, u));
        g.lineTo(k.right - k.insetRight * u, lerp(k.top, k.bottom, u));
      }
      g.stroke();
    };

    const draw = () => {
      const { x, y, tilt, speed } = pose();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);

      // A pool of light that brightens with each landing, and the cart's shadow.
      // It ends inside the canvas, which would otherwise show as a square when made smaller.
      const reach = Math.min(wide * 0.95, W - mid, k.top + tall * 0.4);
      const glow = g.createRadialGradient(mid, k.top + tall * 0.4, 10, mid, k.top + tall * 0.4, reach);
      glow.addColorStop(0, `rgb(205 245 106 / ${0.2 + flash * 0.22})`);
      glow.addColorStop(1, 'rgb(205 245 106 / 0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, W, H);
      // Fades out before the canvas ends, so there is no line across the page.
      const ground = g.createLinearGradient(0, H - 70, 0, H);
      ground.addColorStop(0, 'rgb(20 21 17 / 0)');
      ground.addColorStop(1, 'rgb(20 21 17 / 1)');
      g.fillStyle = ground;
      g.fillRect(0, H - 70, W, 70);
      g.fillStyle = 'rgb(0 0 0 / 0.5)';
      g.beginPath();
      g.ellipse(mid + x, floor + 2, wide * 0.46, 7, 0, 0, Math.PI * 2);
      g.fill();
      if (speed > 0.06 && t > 0.02) {
        g.strokeStyle = `rgb(205 245 106 / ${Math.min(0.55, speed)})`;
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        for (let i = 0; i < 6; i++) {
          const ly = lerp(k.top - 8, floor - 8, i / 5);
          const lx = k.left + x - 26 - ((i * 37) % 40);
          g.moveTo(lx, ly);
          g.lineTo(lx - 50 - speed * 90, ly);
        }
        g.stroke();
      }

      // Still falling: a streak behind each thing.
      for (const b of world.balls) if (!b.landed) {
        const long = clamp(b.vy * 0.07, 0, 120);
        const streak = g.createLinearGradient(0, b.y - long, 0, b.y);
        streak.addColorStop(0, 'rgb(255 255 255 / 0)');
        streak.addColorStop(1, 'rgb(255 255 255 / 0.22)');
        g.fillStyle = streak;
        g.fillRect(b.x - b.r * 0.72, b.y - long, b.r * 1.44, long);
      }

      g.save();
      // It leans about its back wheel.
      g.translate(wheels[0]! + x, floor);
      g.rotate(tilt);
      g.translate(-wheels[0]!, -floor);
      const turn = x / wheel;

      // Under the basket: frame and wheels, which stay on the floor.
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = '#8FA45A';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(k.left + k.insetLeft + 4, k.bottom + y);
      g.lineTo(wheels[0]! - 6, floor - wheel * 1.7);
      g.lineTo(wheels[1]! + 8, floor - wheel * 1.7);
      g.lineTo(k.right - k.insetRight - 6, k.bottom + y);
      g.stroke();
      for (const wx of wheels) {
        g.fillStyle = '#0B0B0A';
        g.strokeStyle = '#F6F4EC';
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(wx, floor - wheel, wheel - 1.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = turn + (i * Math.PI) / 3;
          g.moveTo(wx - Math.cos(a) * (wheel - 3), floor - wheel - Math.sin(a) * (wheel - 3));
          g.lineTo(wx + Math.cos(a) * (wheel - 3), floor - wheel + Math.sin(a) * (wheel - 3));
        }
        g.stroke();
      }

      g.translate(0, y);
      // The inside, what's in it, then the wires in front.
      g.fillStyle = 'rgb(28 34 18 / 0.85)';
      g.beginPath();
      g.moveTo(k.left, k.top);
      g.lineTo(k.right, k.top);
      g.lineTo(k.right - k.insetRight, k.bottom);
      g.lineTo(k.left + k.insetLeft, k.bottom);
      g.closePath();
      g.fill();
      grid(0.18, 1.5);
      for (const b of world.balls) if (b.landed) ballAt(b);
      grid(0.6, 1.8);
      g.strokeStyle = LIME;
      g.lineWidth = 7;
      g.beginPath();
      // The rim, up to the handle at the back.
      g.moveTo(k.right, k.top);
      g.lineTo(k.left, k.top);
      g.lineTo(k.left - 17, k.top - 26);
      g.lineTo(k.left - 38, k.top - 26);
      g.moveTo(k.left + k.insetLeft, k.bottom);
      g.lineTo(k.right - k.insetRight, k.bottom);
      g.stroke();
      g.strokeStyle = '#FC8019';
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(k.left - 22, k.top - 26);
      g.lineTo(k.left - 40, k.top - 26);
      g.stroke();
      g.restore();

      for (const b of world.balls) if (!b.landed) ballAt(b);
      for (const b of bits) {
        g.globalAlpha = clamp((b.life / b.full) * 1.6, 0, 1);
        g.fillStyle = b.colour;
        if (b.paper) {
          g.save();
          g.translate(b.x, b.y);
          g.rotate(b.angle);
          g.scale(1, Math.cos(b.angle * 1.7));
          g.fillRect(-b.size / 2, -b.size * 0.8, b.size, b.size * 1.6);
          g.restore();
        } else {
          g.beginPath();
          g.arc(b.x, b.y, b.size, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    };

    // The heap stands a little above the rim, and must stay in sight on a short phone.
    const needs = H - (k.top - r * 3.4);
    const fit = new ResizeObserver(([e]) => {
      el.style.transform = `scale(${Math.min(1, e!.contentRect.height / needs)})`;
    });
    fit.observe(el.parentElement!);

    let frame = 0;
    let last = 0;
    const still = calm();
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (still) {
        // No motion asked for: everything is simply in the cart.
        const p = live.current;
        t = ROLL_IN + 1;
        while (dropped < p.added.length) {
          world.drop(p.added[dropped]!, k.left + r + (k.right - k.left - 2 * r) * ((dropped * 0.618 + 0.3) % 1), k.top - 60, sizeOf(dropped), 0, 0);
          dropped++;
          for (let i = 0; i < 40; i++) landed += world.advance(1 / 40).length;
          p.onLand(landed);
        }
        if (p.finished && !full) {
          full = true;
          p.onFull();
        }
        if (p.leaving && !gone) {
          gone = true;
          p.onGone();
        }
      } else update(dt);
      draw();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      fit.disconnect();
    };
  }, []);

  return (
    <div aria-hidden="true" className="relative min-h-0 flex-1 overflow-hidden">
      <canvas ref={canvas} data-cart-scene="" className="absolute bottom-0 left-0 block origin-bottom transition-transform duration-500 motion-reduce:transition-none" />
      {/* Things without a photo are drawn from their icon. */}
      <div ref={drawn} hidden>
        {props.items.filter((i) => !(i.id in GROCERY_PHOTOS)).map((i) => <span key={i.id} data-id={i.id}><GroceryIcon id={i.id} icon={i.icon} tint={i.tint} size={96} radius={0} /></span>)}
      </div>
    </div>
  );
}

/** Each item as a round picture, drawn once, with the colour it splashes in. Filled in as the photos load. */
function loadSprites(items: readonly GroceryItem[], size: number, drawn: HTMLElement): ReadonlyMap<string, Sprite> {
  const out = new Map<string, Sprite>();
  const px = Math.ceil(size);
  let packets = 0;
  for (const i of items) {
    const photo = GROCERY_PHOTOS[i.id];
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    const g = c.getContext('2d')!;
    const behind = photo ? '#3A3A34' : PACKETS[packets++ % PACKETS.length]!;
    const sprite: Sprite = { img: c, colour: photo ? LIME : behind };
    out.set(i.id, sprite);
    const paint = (img: HTMLImageElement | null) => {
      g.save();
      g.beginPath();
      g.arc(px / 2, px / 2, px / 2 - 1, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = behind;
      g.fillRect(0, 0, px, px);
      if (img) g.drawImage(img, photo ? 0 : px * 0.1, photo ? 0 : px * 0.1, photo ? px : px * 0.8, photo ? px : px * 0.8);
      // Rounder: light from above, darker underneath.
      const shade = g.createRadialGradient(px * 0.36, px * 0.28, px * 0.05, px / 2, px / 2, px / 2);
      shade.addColorStop(0, 'rgb(255 255 255 / 0.28)');
      shade.addColorStop(0.5, 'rgb(255 255 255 / 0)');
      shade.addColorStop(1, 'rgb(0 0 0 / 0.36)');
      g.fillStyle = shade;
      g.fillRect(0, 0, px, px);
      g.restore();
    };
    paint(null);
    const img = new Image();
    img.onload = () => {
      paint(img);
      if (!photo) return;
      const one = document.createElement('canvas');
      one.width = one.height = 1;
      const o = one.getContext('2d')!;
      o.drawImage(img, 0, 0, 1, 1);
      const [red, green, blue] = o.getImageData(0, 0, 1, 1).data;
      const lift = (v: number | undefined) => Math.min(255, Math.round((v ?? 0) * 1.35 + 20));
      sprite.colour = `rgb(${lift(red)} ${lift(green)} ${lift(blue)})`;
    };
    if (photo) img.src = photo.src;
    else {
      const svg = drawn.querySelector(`[data-id="${CSS.escape(i.id)}"] svg`);
      if (svg) img.src = `data:image/svg+xml;utf8,${encodeURIComponent(new XMLSerializer().serializeToString(svg).replace(/ style="[^"]*"/, ''))}`;
    }
  }
  return out;
}
