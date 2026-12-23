import { Bricolage_Grotesque } from 'next/font/google';

/** Latin headlines in the dark look. Indian scripts have no glyphs in it, so they fall through to Noto. */
const bricolage = Bricolage_Grotesque({ variable: '--font-bricolage', subsets: ['latin'], weight: '700' });
export const displayFont = 'font-display';
export const displayFontVar = bricolage.variable;
