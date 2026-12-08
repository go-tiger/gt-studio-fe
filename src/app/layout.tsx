import type { Metadata, Viewport } from 'next';
import { Noto_Sans_KR, Silkscreen } from 'next/font/google';
import './globals.css';

const notoSansKr = Noto_Sans_KR({
  variable: '--font-noto-sans-kr',
  weight: ['400', '500', '700', '900'],
  subsets: ['latin'],
  display: 'swap',
});

const silkscreen = Silkscreen({
  variable: '--font-silkscreen',
  weight: ['400', '700'],
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GT Studio',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang='ko' className={`${notoSansKr.variable} ${silkscreen.variable}`}>
      <body>{children}</body>
    </html>
  );
}
