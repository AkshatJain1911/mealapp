import type { ComponentType } from 'react';
import type { LanguageCode } from '@/i18n/first-run';
import {
  BegunBhaja, Bhakri, CoconutChutney, Dahi, Dal, Dhokla, Dosa, FishCurry, Idli, Kadhi, Lemon, Luchi, PalakPaneer, Pesarattu, Phulka,
  Pickle, Pithla, RagiMudde, Rajma, Rice, Salad, Sambar, Thecha, Thepla, Undhiyu, Usal, Vada,
} from './food-art';

/** One thing on the plate: its centre and size as % of the plate, in the order it lands. */
export interface Serving { art: ComponentType; x: number; y: number; size: number; turn?: number }
export interface RegionalPlate {
  /** The light behind the plate, on the dark screen. */
  glow: string;
  /** Served on a banana leaf. */
  leaf?: true;
  servings: readonly Serving[];
}

/** A meal from where each language is spoken. English gets a bit of everything. Names: `welcome.plate`. */
export const PLATES: Readonly<Record<LanguageCode, RegionalPlate>> = {
  en: { glow: '#8E2346', servings: [
    { art: Rice, x: 37, y: 62, size: 38 }, { art: Phulka, x: 66, y: 67, size: 33 },
    { art: PalakPaneer, x: 30, y: 31, size: 27 }, { art: Dal, x: 57, y: 23, size: 27 }, { art: Dahi, x: 78, y: 41, size: 20 }, { art: Salad, x: 50, y: 44, size: 14 }] },
  hi: { glow: '#7E2214', servings: [
    { art: Phulka, x: 65, y: 63, size: 42 }, { art: Rice, x: 33, y: 65, size: 33 },
    { art: Rajma, x: 34, y: 29, size: 30 }, { art: Dahi, x: 63, y: 24, size: 23 }, { art: Salad, x: 48, y: 46, size: 15 }, { art: Pickle, x: 81, y: 38, size: 15 }] },
  ta: { glow: '#1C7040', leaf: true, servings: [
    { art: Idli, x: 36, y: 60, size: 46 }, { art: Vada, x: 68, y: 71, size: 25 },
    { art: Sambar, x: 72, y: 41, size: 29 }, { art: CoconutChutney, x: 46, y: 23, size: 25 }, { art: Thecha, x: 24, y: 34, size: 15 }] },
  te: { glow: '#8F5A0C', leaf: true, servings: [
    { art: Pesarattu, x: 38, y: 62, size: 46 }, { art: Rice, x: 71, y: 66, size: 31 },
    { art: Dal, x: 33, y: 28, size: 26 }, { art: Pickle, x: 60, y: 22, size: 21 }, { art: CoconutChutney, x: 79, y: 40, size: 20 }] },
  bn: { glow: '#214F96', servings: [
    { art: Rice, x: 39, y: 65, size: 40 }, { art: Luchi, x: 73, y: 61, size: 31 },
    { art: FishCurry, x: 34, y: 28, size: 33 }, { art: Dal, x: 65, y: 26, size: 24 }, { art: BegunBhaja, x: 55, y: 48, size: 17 }] },
  mr: { glow: '#98410F', servings: [
    { art: Bhakri, x: 41, y: 63, size: 44 }, { art: Rice, x: 74, y: 65, size: 27 },
    { art: Pithla, x: 34, y: 27, size: 29 }, { art: Usal, x: 65, y: 26, size: 27 }, { art: Thecha, x: 84, y: 44, size: 14 }, { art: Lemon, x: 57, y: 47, size: 11 }] },
  kn: { glow: '#74246C', leaf: true, servings: [
    { art: Dosa, x: 54, y: 70, size: 54, turn: -4 }, { art: RagiMudde, x: 30, y: 53, size: 29 },
    { art: Sambar, x: 42, y: 24, size: 28 }, { art: CoconutChutney, x: 70, y: 27, size: 22 }, { art: Pickle, x: 80, y: 46, size: 15 }] },
  gu: { glow: '#0F6E70', servings: [
    { art: Dhokla, x: 36, y: 62, size: 37 }, { art: Thepla, x: 70, y: 65, size: 35 },
    { art: Kadhi, x: 36, y: 27, size: 28 }, { art: Undhiyu, x: 65, y: 26, size: 27 }, { art: Pickle, x: 85, y: 43, size: 13 }] },
};
