import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/legal';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard', '/dashboard/', '/manage/', '/claim/', '/reset-password/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
