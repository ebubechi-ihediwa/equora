import type { Metadata, Viewport } from 'next';
import { AppProviders } from '@/providers/app-providers';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Equora — The Web3 Equity Exchange', template: '%s · Equora' },
  description: 'Own a piece of what comes next. Equora is a Stellar Testnet demo of an equity marketplace for technology and Web3 companies.',
};
export const viewport: Viewport = { themeColor: '#030500', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><AppProviders>{children}</AppProviders></body>
    </html>
  );
}
