import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/legal';
import { COMPARISON_SLUG_PAIRS, VERTICAL_SLUG_PAIRS } from '@/lib/seo-pages';

function localizedEntry(
  enPath: string,
  esPath: string,
  lastModified: Date,
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
  priority: number,
): MetadataRoute.Sitemap {
  const enUrl = `${SITE_URL}${enPath}`;
  const esUrl = `${SITE_URL}/es${esPath}`;
  const languages = {
    en: enUrl,
    es: esUrl,
    'x-default': enUrl,
  };

  return [
    { url: enUrl, lastModified, changeFrequency, priority, alternates: { languages } },
    { url: esUrl, lastModified, changeFrequency, priority, alternates: { languages } },
  ];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const verticalEntries = VERTICAL_SLUG_PAIRS.flatMap((pair) =>
    localizedEntry(`/for/${pair.en}`, `/para/${pair.es}`, lastModified, 'monthly', 0.85),
  );

  const comparisonEntries = COMPARISON_SLUG_PAIRS.flatMap((pair) =>
    localizedEntry(`/compare/${pair.en}`, `/comparar/${pair.es}`, lastModified, 'monthly', 0.8),
  );

  return [
    ...localizedEntry('', '', lastModified, 'weekly', 1),
    ...localizedEntry('/demo', '/demo', lastModified, 'weekly', 0.9),
    ...localizedEntry(
      '/cancellation-calculator',
      '/calculadora-cancelaciones',
      lastModified,
      'weekly',
      0.9,
    ),
    ...verticalEntries,
    ...comparisonEntries,
    ...localizedEntry('/register', '/register', lastModified, 'monthly', 0.8),
    ...localizedEntry('/login', '/login', lastModified, 'monthly', 0.5),
    ...localizedEntry('/terms', '/terminos', lastModified, 'yearly', 0.3),
    ...localizedEntry('/privacy', '/privacidad', lastModified, 'yearly', 0.3),
  ];
}
