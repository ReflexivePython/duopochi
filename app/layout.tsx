import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Fredoka, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { SWRegister } from '@/components/pwa/sw-register';
import './globals.css';

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#F26B5B',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'DuoPochi · Mascota Virtual Compartida 3D',
  description:
    'Mascota virtual compartida en 3D y burbujas 2.5D para cuidar en pareja en tiempo real.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'DuoPochi',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icons/apple-touch-icon.png',
  },
  openGraph: {
    title: 'DuoPochi · Mascota Virtual Compartida 3D',
    description:
      'Mascota virtual compartida en 3D y burbujas 2.5D para cuidar en pareja en tiempo real.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DuoPochi · Mascota Virtual Compartida 3D',
    description:
      'Mascota virtual compartida en 3D y burbujas 2.5D para cuidar en pareja en tiempo real.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${fredoka.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#F6F3EC] text-[#2B231D] dark:bg-[#151922] dark:text-[#F4EFE6] font-[family-name:var(--font-sans)] antialiased" suppressHydrationWarning>
        <Script src="/theme-init.js" strategy="beforeInteractive" />
        <SWRegister />
        {children}
      </body>
    </html>
  );
}
