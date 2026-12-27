import type { Metadata, Viewport } from 'next';
import {
  Inter, Noto_Sans_Bengali, Noto_Sans_Devanagari, Noto_Sans_Gujarati, Noto_Sans_Kannada, Noto_Sans_Tamil, Noto_Sans_Telugu,
} from 'next/font/google';
import { t } from '@/i18n';
import { BackGuard } from '@/nav/back-guard';
import './globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });
// Indian scripts: not preloaded. The browser fetches a face only when its script is rendered.
const devanagari = Noto_Sans_Devanagari({ variable: '--font-noto-devanagari', subsets: ['devanagari'], preload: false });
const bengali = Noto_Sans_Bengali({ variable: '--font-noto-bengali', subsets: ['bengali'], preload: false });
const tamil = Noto_Sans_Tamil({ variable: '--font-noto-tamil', subsets: ['tamil'], preload: false });
const telugu = Noto_Sans_Telugu({ variable: '--font-noto-telugu', subsets: ['telugu'], preload: false });
const kannada = Noto_Sans_Kannada({ variable: '--font-noto-kannada', subsets: ['kannada'], preload: false });
const gujarati = Noto_Sans_Gujarati({ variable: '--font-noto-gujarati', subsets: ['gujarati'], preload: false });
const fontVars = [inter, devanagari, bengali, tamil, telugu, kannada, gujarati].map((f) => f.variable).join(' ');

export const metadata: Metadata = {
  title: t('app.name'),
  description: t('app.description'),
  // On an iPhone's home screen: full screen, under a black status bar.
  appleWebApp: { capable: true, title: t('app.name'), statusBarStyle: 'black' },
};

// resizes-content: Android Chrome shrinks the layout for the keyboard. iOS Safari ignores it; the
// first-run shell follows the visual viewport instead (use-visual-viewport.ts).
export const viewport: Viewport = { themeColor: '#0b0b0a', viewportFit: 'cover', interactiveWidget: 'resizes-content' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${fontVars} antialiased`}>
      <body>
        {children}
        <BackGuard />
      </body>
    </html>
  );
}
