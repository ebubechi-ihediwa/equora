import { ImageResponse } from 'next/og';
import { PreviewArt } from '@/lib/brand-art';

export const alt = 'Equora: tokenised equity on Stellar. Own a piece of what comes next.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(<PreviewArt />, size);
}
