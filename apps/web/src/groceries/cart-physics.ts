/**
 * Groceries falling into a cart: circles with gravity, bounce, spin and friction, in a basket with
 * sloping sides. Pure and small (a few dozen circles), so it costs little on a cheap phone. Lengths are px,
 * time is seconds, y grows downwards. Drawn by components/cart-scene.tsx.
 */

/** The inside of the basket. Its walls go on straight up above the rim, unseen, so a heap can't roll off. */
export interface Basket { left: number; right: number; top: number; bottom: number; insetLeft: number; insetRight: number }

export interface Ball {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  spin: number;
  /** It has touched the basket or something in it. */
  landed: boolean;
  /** Where it was before this step. */
  px: number;
  py: number;
}

export interface Hit { ball: Ball; speed: number }

const GRAVITY = 2500;
const STEP = 1 / 240;
const BOUNCE = 0.3;
const GRIP = 0.12;
const MAX_SPEED = 1900;

/** Big enough that `n` of them fill the basket and heap over its rim. */
export function ballRadius(b: Basket, n: number): number {
  const area = (b.right - b.left - (b.insetLeft + b.insetRight) / 2) * (b.bottom - b.top);
  return Math.max(12, Math.min((b.bottom - b.top) * 0.26, Math.sqrt((area * 1.02) / (Math.max(1, n) * Math.PI))));
}

export class CartWorld {
  readonly balls: Ball[] = [];
  private left = 0;
  constructor(readonly basket: Basket) {}

  drop(id: string, x: number, y: number, r: number, vx: number, spin: number) {
    this.balls.push({ id, x, y, vx, vy: 260, r, angle: 0, spin, landed: false, px: x, py: y });
  }

  /** Everything in the basket jumps. `rand` gives 0 to 1. */
  hop(speed: number, rand: () => number) {
    for (const b of this.balls) {
      b.vy -= speed * (0.6 + rand() * 0.6);
      b.vx += (rand() - 0.5) * speed * 0.5;
      b.spin += (rand() - 0.5) * 14;
    }
  }

  /** Moves everything on by `dt`, and returns what landed for the first time. */
  advance(dt: number): Hit[] {
    const hits: Hit[] = [];
    // A slow frame slows the fall down instead of letting things jump through each other.
    this.left += Math.min(dt, 1 / 20);
    for (; this.left >= STEP; this.left -= STEP) this.step(hits);
    return hits;
  }

  /** The fastest anything is still moving. */
  speed(): number {
    return this.balls.reduce((m, b) => Math.max(m, Math.hypot(b.vx, b.vy)), 0);
  }

  private step(hits: Hit[]) {
    const { balls } = this;
    for (const b of balls) {
      b.px = b.x;
      b.py = b.y;
      b.vy = Math.min(MAX_SPEED, b.vy + GRAVITY * STEP);
      b.vx *= 0.9994;
      b.x += b.vx * STEP;
      b.y += b.vy * STEP;
      b.angle += b.spin * STEP;
      b.spin *= 0.998;
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) this.touch(balls[i]!, balls[j]!, hits);
      for (const b of balls) this.contain(b, hits);
    }
    // Something wedged in the pile keeps gaining speed it can't use: hold it to how far it really moved.
    for (const b of balls) {
      const v = Math.hypot(b.vx, b.vy);
      const moved = Math.hypot(b.x - b.px, b.y - b.py) / STEP;
      if (b.landed && v < 220 && v > moved) {
        b.vx *= moved / v;
        b.vy *= moved / v;
        b.spin *= 0.97;
      }
    }
  }

  private land(b: Ball, speed: number, hits: Hit[]) {
    if (b.landed) return;
    b.landed = true;
    hits.push({ ball: b, speed });
  }

  private touch(a: Ball, b: Ball, hits: Hit[]) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const reach = a.r + b.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= reach * reach) return;
    const d = Math.sqrt(d2) || 0.01;
    const nx = d2 ? dx / d : 0;
    const ny = d2 ? dy / d : 1;
    const push = (reach - d) * 0.5;
    a.x -= nx * push;
    a.y -= ny * push;
    b.x += nx * push;
    b.y += ny * push;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    // Two things meeting in the air haven't landed.
    if (a.landed || b.landed) {
      this.land(a, -vn, hits);
      this.land(b, -vn, hits);
    }
    if (vn >= 0) return;
    const hit = (-vn * (1 + (vn < -90 ? BOUNCE : 0))) / 2;
    a.vx -= nx * hit;
    a.vy -= ny * hit;
    b.vx += nx * hit;
    b.vy += ny * hit;
    // Rubbing turns sliding into spin.
    const slide = ((b.vx - a.vx) * -ny + (b.vy - a.vy) * nx) * GRIP;
    a.vx += -ny * slide * 0.5;
    a.vy += nx * slide * 0.5;
    b.vx -= -ny * slide * 0.5;
    b.vy -= nx * slide * 0.5;
    a.spin += (slide / a.r) * 0.6;
    b.spin += (slide / b.r) * 0.6;
    a.spin *= 0.985;
    b.spin *= 0.985;
  }

  private contain(b: Ball, hits: Hit[]) {
    const k = this.basket;
    const h = k.bottom - k.top;
    if (b.y + b.r > k.bottom) {
      this.land(b, b.vy, hits);
      b.y = k.bottom - b.r;
      if (b.vy > 0) b.vy = b.vy > 90 ? -b.vy * BOUNCE : 0;
      b.vx *= 0.97;
      b.spin += (b.vx / b.r - b.spin) * 0.2;
    }
    // The sides lean in towards the floor.
    const deep = Math.max(0, Math.min(1, (b.y - k.top) / h));
    const from = k.left + k.insetLeft * deep + b.r;
    const to = k.right - k.insetRight * deep - b.r;
    if (b.x < from) {
      b.x = from;
      if (b.vx < 0) b.vx *= -BOUNCE;
      b.spin += b.vy * 0.0006;
    } else if (b.x > to) {
      b.x = to;
      if (b.vx > 0) b.vx *= -BOUNCE;
      b.spin -= b.vy * 0.0006;
    }
  }
}
