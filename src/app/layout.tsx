import type { Metadata, Viewport } from 'next';
import { Noto_Sans_KR, Nunito_Sans, Silkscreen } from 'next/font/google';
import '@/styles/globals.css';

const notoSansKr = Noto_Sans_KR({
  variable: '--font-noto-sans-kr',
  weight: ['400', '500', '600', '700', '900'],
  subsets: ['latin'],
  display: 'swap',
});

const silkscreen = Silkscreen({
  variable: '--font-silkscreen',
  weight: ['400', '700'],
  subsets: ['latin'],
  display: 'swap',
});

const nunitoSans = Nunito_Sans({
  weight: ['400', '500'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-launcher',
});

export const metadata: Metadata = {
  title: 'GT Studio',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#141613',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang='ko'
      data-scroll-behavior='smooth'
      className={`${notoSansKr.variable} ${silkscreen.variable} ${nunitoSans.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
