import type { Metadata, Viewport } from 'next';
import './globals.css';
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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Epilogue:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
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
