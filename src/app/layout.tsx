import type { Metadata, Viewport } from 'next';
import '../styles.css';

export const metadata: Metadata = {
  title: 'Kamayo · Learn Filipino Sign Language (FSL) through play',
  description:
    'Kamayo is a free 3D game for learning Filipino Sign Language (FSL): five islands, 100 levels and real signer videos.',
  icons: {
    icon: '/visual/maya/logo-circle.webp',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#167967',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..600&family=Manrope:wght@600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
        />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
