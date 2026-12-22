/**
 * Shrinks a recipe photo on the phone before it is sent: the longest edge to READ_MAX_EDGE, as
 * JPEG. A 12-megapixel photo goes from ~4 MB to a few hundred KB, which matters on a patchy
 * connection. Canvas only, no library.
 */
import { READ_MAX_BYTES, READ_MAX_EDGE } from './read-types';

export class PhotoError extends Error {
  constructor(readonly kind: 'open' | 'too_large') {
    super(kind);
  }
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new PhotoError('open')); };
    img.src = url;
  });
}

const toBlob = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new PhotoError('open'))), 'image/jpeg', q));

const toBase64 = (b: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(new PhotoError('open'));
    r.readAsDataURL(b);
  });

export async function resizePhoto(file: Blob): Promise<{ data: string; media_type: 'image/jpeg' }> {
  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    source = await loadImage(file);
  }
  const w = source.width;
  const h = source.height;
  if (!w || !h) throw new PhotoError('open');
  const k = Math.min(1, READ_MAX_EDGE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * k));
  canvas.height = Math.max(1, Math.round(h * k));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new PhotoError('open');
  ctx.fillStyle = '#FFFFFF'; // a transparent PNG would otherwise turn black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ('close' in source) source.close();
  try {
    let q = 0.85;
    let blob = await toBlob(canvas, q);
    while (blob.size > READ_MAX_BYTES && q > 0.45) {
      q -= 0.15;
      blob = await toBlob(canvas, q);
    }
    if (blob.size > READ_MAX_BYTES) throw new PhotoError('too_large');
    return { data: await toBase64(blob), media_type: 'image/jpeg' };
  } finally {
    canvas.width = 0; // frees the bitmap now on low-memory phones
    canvas.height = 0;
  }
}
