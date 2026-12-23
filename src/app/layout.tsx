import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/site/Providers';
import AssistantMount from '@/components/assistant/AssistantMount';
import Analytics from '@/components/site/Analytics';
import Tracker from '@/components/site/Tracker';

import { getTheme, themeCss } from '@/lib/theme';
import { DEFAULT_THEME } from '@/lib/theme-shared';
import { SITE as site, OG_DEFAULT } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'QEVANTRIVO — App, Web, Software, AI ChatBot & AI Automation', template: '%s | QEVANTRIVO' },
  description:
    'QEVANTRIVO is a digital development and AI solutions agency: App Development, Web Development, Software Development, AI ChatBot Development and AI Automation.',
  openGraph: { title: 'QEVANTRIVO', description: 'Building digital experiences that move businesses forward.', type: 'website', siteName: 'QEVANTRIVO', locale: 'en_US', images: [OG_DEFAULT] },
  twitter: { card: 'summary_large_image', images: [OG_DEFAULT.url] },
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
  icons: { icon: '/brand/logo-mark.png', apple: '/brand/logo-mark.png' },
};
export const viewport: Viewport = { themeColor: '#000A35', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = await getTheme().catch(() => DEFAULT_THEME);
  const css = themeCss(theme);
  return (
    <html lang="en">
      {css ? <head><style id="qv-theme" dangerouslySetInnerHTML={{ __html: css }} /></head> : null}
      <body><Providers motion={theme.animation}>{children}</Providers>
        <AssistantMount /><Analytics /><Tracker /></body>
    </html>
  );
}
