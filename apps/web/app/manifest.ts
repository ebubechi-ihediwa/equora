import type { MetadataRoute } from 'next';
import { BRAND } from '@/lib/brand-colors';
import { SITE } from '@/lib/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name}: ${SITE.tagline}`, short_name: SITE.name, description: SITE.description,
    start_url: '/', display: 'standalone', background_color: BRAND.canvas, theme_color: BRAND.canvas,
    icons: [{ src: '/icon', sizes: '64x64', type: 'image/png' }, { src: '/apple-icon', sizes: '180x180', type: 'image/png' }],
  };
}
