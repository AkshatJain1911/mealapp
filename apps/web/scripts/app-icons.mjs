// Draws the app icon (the thali logo on lime) at every size a phone asks for. Run after changing it:
//   node scripts/app-icons.mjs
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const sharp = createRequire(import.meta.url)('sharp');
const root = fileURLToPath(new URL('..', import.meta.url));

const BOWLS = [[60, 37.5, '#CDF56A'], [39.5, 73, '#F2552C'], [80.5, 73, '#F8B62D']];
// Drawn on the logo's 120 grid. The plate stays inside Android's safe circle (80% of the width).
const plate = `<circle cx="60" cy="60" r="58" fill="#14140F"/><circle cx="60" cy="60" r="51" fill="none" stroke="#55554D" stroke-width="2"/>`
  + BOWLS.map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="18.5" fill="#FBFAF5"/><circle cx="${x}" cy="${y}" r="13.5" fill="${c}"/>`).join('');
const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<rect width="1024" height="1024" fill="#CDF56A"/><g transform="translate(98 98) scale(6.9)">${plate}</g></svg>`);
const small = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 120 120">${plate}</svg>`);

const png = (size) => sharp(svg).resize(size, size).removeAlpha().png({ palette: true }).toBuffer();
await writeFile(`${root}public/icons/icon-192.png`, await png(192));
await writeFile(`${root}public/icons/icon-512.png`, await png(512));
await writeFile(`${root}src/app/apple-icon.png`, await png(180));

// The browser tab: the plate alone. An .ico file is a 22-byte header around a PNG.
const tab = await sharp(small).resize(48, 48).png().toBuffer();
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 48; head[7] = 48;
head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(tab.length, 14); head.writeUInt32LE(22, 18);
await writeFile(`${root}src/app/favicon.ico`, Buffer.concat([head, tab]));
