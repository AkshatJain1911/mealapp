// Mean pixel difference between each flow screenshot and its tile in design/flow-screens.png
// (4 × 2 tiles of 390×844). 0 = identical; anti-aliasing alone gives about 1–2.
// Usage: node scripts/compare-flow.mjs <shotsDir> [--save]   (--save writes side-by-side diffs)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const dir = process.argv[2] ?? 'screenshots/flow';
const save = process.argv.includes('--save');
const NAMES = ['1-setup-day', '2-setup-week', '3-setup-groceries', '4-home-not-ordered', '5-home', '6-week-from-home', '7-groceries-from-home', '8-sunday'];
const url = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const result = await page.evaluate(async ({ design, shots, save }) => {
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const img = await load(design);
    const c = new OffscreenCanvas(img.width, img.height);
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const all = g.getImageData(0, 0, img.width, img.height).data;
    // Tiles: runs of columns / rows that are not pure white.
    const white = (x, y) => { const k = (y * img.width + x) * 4; return all[k] > 250 && all[k + 1] > 250 && all[k + 2] > 250; };
    const runs = (n, blank) => { const r = []; let s = -1; for (let i = 0; i <= n; i++) { const b = i === n || blank(i); if (!b && s < 0) s = i; if (b && s >= 0) { if (i - s > 200) r.push([s, i]); s = -1; } } return r; };
    const cols = runs(img.width, (x) => { for (let y = 0; y < img.height; y += 4) if (!white(x, y)) return false; return true; });
    const rows = runs(img.height, (y) => { for (let x = 0; x < img.width; x += 4) if (!white(x, y)) return false; return true; });
    const tiles = rows.flatMap(([y0, y1]) => cols.map(([x0, x1]) => ({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 })));
    const out = [];
    for (let i = 0; i < shots.length; i++) {
      const t = tiles[i];
      if (!t || !shots[i]) { out.push({ i, error: 'missing' }); continue; }
      const s = await load(shots[i]);
      const w = Math.min(t.w, s.width), h = Math.min(t.h, s.height);
      const a = g.getImageData(t.x, t.y, w, h).data;
      const sc = new OffscreenCanvas(s.width, s.height);
      const sg = sc.getContext('2d');
      sg.drawImage(s, 0, 0);
      const b = sg.getImageData(0, 0, w, h).data;
      let sum = 0;
      const band = new Array(Math.ceil(h / 100)).fill(0);
      for (let k = 0; k < a.length; k += 4) {
        const d = (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2])) / 3;
        sum += d;
        band[Math.floor(k / 4 / w / 100)] += d;
      }
      let diff = null;
      if (save) {
        const dc = new OffscreenCanvas(w * 3, h);
        const dg = dc.getContext('2d');
        dg.putImageData(new ImageData(new Uint8ClampedArray(a), w, h), 0, 0);
        dg.drawImage(s, w, 0);
        const m = new Uint8ClampedArray(a.length);
        for (let k = 0; k < a.length; k += 4) { const d = (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2])) / 3; m[k] = 255; m[k + 1] = m[k + 2] = 255 - Math.min(255, d * 3); m[k + 3] = 255; }
        dg.putImageData(new ImageData(m, w, h), w * 2, 0);
        const blob = await dc.convertToBlob();
        diff = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
      }
      out.push({ i, tile: t, size: [s.width, s.height], mean: sum / (w * h), bands: band.map((x, j) => Math.round((x / (w * Math.min(100, h - j * 100))) * 10) / 10), diff });
    }
    return { tiles, out };
  }, { design: url(new URL('../../../design/flow-screens.png', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), shots: NAMES.map((n) => { try { return url(join(dir, `${n}.png`)); } catch { return null; } }), save });
  console.log('tiles:', result.tiles.map((t) => `${t.x},${t.y} ${t.w}x${t.h}`).join('  '));
  for (const r of result.out) {
    if (r.error) { console.log(`${NAMES[r.i]}: ${r.error}`); continue; }
    console.log(`${NAMES[r.i].padEnd(24)} mean ${r.mean.toFixed(2)}   by 100 px band: ${r.bands.join(' ')}`);
    if (r.diff) writeFileSync(join(dir, `diff-${NAMES[r.i]}.png`), Buffer.from(r.diff, 'base64'));
  }
} finally {
  await browser.close();
}
