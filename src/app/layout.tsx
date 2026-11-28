import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import './globals.css';
import './brand-theme.css';
import { PwaRegister } from '@/components/pwa-register';

const manrope = Manrope({ subsets: ['latin'], weight: 'variable', variable: '--font-ui' });
export const metadata: Metadata = {
  title: { default: 'Early Bird Vacations · CRM', template: '%s · Early Bird Vacations' },
  applicationName: 'Early Bird Vacations',
  icons: {
    icon: [
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  description: 'Simple enquiry and follow-up workspace for travel teams',
  robots: { index: false, follow: false, nocache: true },
};
export const viewport: Viewport = { themeColor: '#173dab', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className={manrope.variable}>{children}<PwaRegister /></body></html>;
}
