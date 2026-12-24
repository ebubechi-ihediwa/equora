import type { Metadata, Viewport } from 'next';
import { AppProviders } from '@/providers/app-providers';
import { SITE } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s · ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [...SITE.keywords],
  authors: [{ name: SITE.name }],
  creator: SITE.name,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: SITE.name, locale: 'en_US', url: '/', title: SITE.title, description: SITE.description },
  twitter: { card: 'summary_large_image', title: SITE.title, description: SITE.description },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, email: false, address: false },
};
export const viewport: Viewport = { themeColor: '#030500', colorScheme: 'dark' };

/** Structured data so search engines can show the name, logo and description as a knowledge panel. */
const JSON_LD = JSON.stringify({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'Organization', name: SITE.name, url: SITE.url, logo: `${SITE.url}/apple-icon`, description: SITE.description },
  { '@type': 'WebSite', name: SITE.name, url: SITE.url, description: SITE.description, inLanguage: 'en' },
] }).replace(/</g, '\\u003c');

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD }} />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
