import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { t } from '@/i18n';
import './globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });

export const metadata: Metadata = {
  title: t('app.name'),
  description: t('app.description'),
};

export const viewport: Viewport = { themeColor: '#edede7', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
