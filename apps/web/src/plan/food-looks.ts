/**
 * What fills a bowl: a real photo for the dishes that have one, else the dish's own colour with a real
 * texture over it (grey crops of the same photos, blended with `overlay`). `food()` in plate.ts is the
 * flat drawing the light screens still use.
 */
import type { CSSProperties } from 'react';
import type { StaticImageData } from 'next/image';
import chickenCurry from '@/photos/chicken-curry.webp';
import dhokla from '@/photos/dhokla.webp';
import dosa from '@/photos/dosa.webp';
import eggCurry from '@/photos/egg-curry.webp';
import khichdi from '@/photos/khichdi.webp';
import luchi from '@/photos/luchi.webp';
import palakPaneer from '@/photos/palak-paneer.webp';
import paratha from '@/photos/paratha.webp';
import pavBhaji from '@/photos/pav-bhaji.webp';
import poha from '@/photos/poha.webp';
import pulao from '@/photos/pulao.webp';
import rajma from '@/photos/rajma.webp';
import bread from '@/photos/texture-bread.webp';
import grain from '@/photos/texture-grain.webp';
import gravy from '@/photos/texture-gravy.webp';
import type { Fill } from './plate';

/** Only the dish itself, never a lookalike: a wrong photo is worse than a textured bowl. */
export const DISH_PHOTOS: Readonly<Record<string, StaticImageData>> = {
  'chicken-curry': chickenCurry, 'khaman-dhokla': dhokla, 'masala-dosa': dosa, 'plain-dosa': dosa, 'egg-curry': eggCurry,
  'moong-dal-khichdi': khichdi, 'palak-paneer': palakPaneer, 'plain-paratha': paratha, 'aloo-paratha': paratha, 'gobhi-paratha': paratha,
  'sattu-paratha': paratha, 'pav-bhaji': pavBhaji, 'kanda-poha': poha, 'veg-pulao': pulao, 'rajma': rajma, 'puri': luchi,
};
const TEXTURES = { bread, grain, gravy };

const SHADE = 'radial-gradient(circle at 36% 28%, rgb(255 255 255 / 0.28), transparent 46%), radial-gradient(circle, transparent 56%, rgb(40 18 0 / 0.34))';

export function fillStyle({ id, color, texture }: Fill): CSSProperties {
  const photo = id && DISH_PHOTOS[id];
  if (photo) return { background: `url(${photo.src}) center/104% no-repeat border-box, ${color}` };
  if (!texture) return { background: `${SHADE}, ${color}` };
  return { background: `${SHADE}, url(${TEXTURES[texture].src}) center/cover border-box, ${color}`, backgroundBlendMode: 'normal, normal, overlay, normal' };
}
