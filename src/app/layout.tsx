import type { Metadata, Viewport } from 'next';
import './globals.css';
import './medusa-motion.css';
import './medusa-orbita.css';
import { ShellProvider } from '@/context/ShellContext';
import { AgendaProvider } from '@/context/AgendaContext';
import { EducationPanelProvider } from '@/context/EducationPanelContext';
import { PersonalOSProvider } from '@/context/PersonalOSContext';
import { MedusaLiveProfileProvider } from '@/context/MedusaLiveProfileContext';
import { FinanceProvider } from '@/context/FinanceContext';
import { MedusaChatProvider } from '@/context/MedusaChatContext';
import { ShellLayout } from '@/components/shell/ShellLayout';
import { PwaRegister } from '@/components/shell/PwaRegister';
import { ClientErrorSentinel } from '@/components/telemetry/ClientErrorSentinel';

export const metadata: Metadata = {
  title: 'Medusa · Personal OS',
  description: 'Medusa Personal OS: Hoje, Agenda, Educação, Corpo, Finanças, Espiritual e Guardian — instalável e offline-first.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/mare.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Medusa',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1.0,
  viewportFit: 'cover',
  themeColor: '#94DFC8',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="light" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="preload" href="/fonts/symbols.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="antialiased selection:bg-medusa-primary selection:text-[#1C2420]">
        <PwaRegister />
        <ClientErrorSentinel />
        <ShellProvider>
          <AgendaProvider>
            <PersonalOSProvider>
              <MedusaLiveProfileProvider>
                <FinanceProvider>
                  <MedusaChatProvider>
                    <EducationPanelProvider>
                      <ShellLayout>{children}</ShellLayout>
                    </EducationPanelProvider>
                  </MedusaChatProvider>
                </FinanceProvider>
              </MedusaLiveProfileProvider>
            </PersonalOSProvider>
          </AgendaProvider>
        </ShellProvider>
      </body>
    </html>
  );
}
