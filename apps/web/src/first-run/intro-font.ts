import { Manrope } from 'next/font/google';

/** The intro's Latin face. It has no Indian scripts, so those fall through to Noto (`.night` in globals.css). */
const manrope = Manrope({ variable: '--font-manrope', subsets: ['latin'] });
export const introFontVar = manrope.variable;
