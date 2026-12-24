import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const at = new Date();
  return [
    { url: SITE.url, lastModified: at, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE.url}/companies`, lastModified: at, changeFrequency: 'daily', priority: 0.8 },
  ];
}
