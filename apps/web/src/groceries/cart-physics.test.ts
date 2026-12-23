import { describe, expect, it } from 'vitest';
import { CartWorld, ballRadius, type Basket } from './cart-physics';

const basket: Basket = { left: 50, right: 340, top: 200, bottom: 370, insetLeft: 14, insetRight: 40 };
const seeded = () => {
  let s = 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

/** Drops n things as the screen does, then lets them come to rest. */
function fill(n: number, frame = 1 / 60) {
  const w = new CartWorld(basket);
  const rand = seeded();
  const r = ballRadius(basket, n);
  let landed = 0;
  for (let i = 0; i < n; i++) {
    w.drop(`i${i}`, basket.left + r + rand() * (basket.right - basket.left - 2 * r), -40, r, (rand() - 0.5) * 160, 6);
    for (let t = 0; t < 0.09; t += frame) landed += w.advance(frame).length;
  }
  for (let t = 0; t < 4; t += frame) landed += w.advance(frame).length;
  return { w, r, landed, rand };
}

describe('groceries falling into the cart', () => {
  for (const n of [1, 5, 18, 35, 60]) {
    it(`${n}: all land once, stay in, rest, and don't sink into each other`, () => {
      const { w, r, landed } = fill(n);
      expect(landed).toBe(n);
      expect(w.speed()).toBeLessThan(60);
      for (const b of w.balls) {
        expect(b.x).toBeGreaterThan(basket.left);
        expect(b.x).toBeLessThan(basket.right);
        expect(b.y + b.r).toBeLessThanOrEqual(basket.bottom + 0.5);
        expect(b.y).toBeGreaterThan(basket.top - 130);
      }
      for (const a of w.balls) for (const b of w.balls) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(r * 2 * 0.72);
    });
  }

  it('heaps over the rim when the cart is full', () => {
    const { w } = fill(35);
    expect(Math.min(...w.balls.map((b) => b.y - b.r))).toBeLessThan(basket.top);
  });

  it('keeps everything in when it hops, and on a slow phone', () => {
    const { w, rand } = fill(35, 1 / 18);
    w.hop(520, rand);
    for (let i = 0; i < 90; i++) w.advance(1 / 18);
    for (const b of w.balls) expect(b.y + b.r).toBeLessThanOrEqual(basket.bottom + 0.5);
    expect(w.speed()).toBeLessThan(60);
  });
});
