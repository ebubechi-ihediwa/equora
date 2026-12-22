import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@equora/shared'],
  // The wallet kit is browser-only; keep its large wallet SDK tree out of the server bundle.
  serverExternalPackages: ['@creit.tech/stellar-wallets-kit'],
  poweredByHeader: false,
};
export default config;
