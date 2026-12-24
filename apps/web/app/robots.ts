import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

/** Public pages are open to crawlers; the signed-in apps and the API proxy are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/issuer', '/overview', '/portfolio', '/activity', '/offerings', '/catalog', '/markets', '/discover', '/real-assets', '/login', '/register'] },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
