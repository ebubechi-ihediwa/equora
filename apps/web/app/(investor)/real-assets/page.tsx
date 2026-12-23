import type { Metadata } from 'next';
import { RwaAssets } from '@/features/market/rwa-assets';

export const metadata: Metadata = { title: 'Real assets on Stellar' };

export default function RealAssetsPage() {
  return <RwaAssets />;
}
