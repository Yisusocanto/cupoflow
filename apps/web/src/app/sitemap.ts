import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/legal';
import { COMPARISON_PAGES, VERTICAL_PAGES } from '@/lib/seo-pages';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const verticalEntries: MetadataRoute.Sitemap = VERTICAL_PAGES.map((page) => ({
    url: `${SITE_URL}/para/${page.slug}`,
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  const comparisonEntries: MetadataRoute.Sitemap = COMPARISON_PAGES.map((page) => ({
    url: `${SITE_URL}/comparar/${page.slug}`,
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/demo`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/calculadora-cancelaciones`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...verticalEntries,
    ...comparisonEntries,
    {
      url: `${SITE_URL}/register`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/login`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/terminos`,
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/privacidad`,
      lastModified,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];
}
