import type { APIRoute } from 'astro';
import { getAllCountySlugs, getAllCitySlugs, getAllZipCodes } from '../lib/db';
import { LASTMOD, SITE } from '../lib/site-meta';

// Many crawlers and tools probe /sitemap.xml by default. The real sitemap is
// split into a sitemap index (sitemap-index.xml). This route serves identical
// index content with a 200 so /sitemap.xml is never a dead end.
const PAGE_SIZE = 5000;

export const GET: APIRoute = async () => {
  const [counties, cities, zips] = await Promise.all([
    getAllCountySlugs(),
    getAllCitySlugs(),
    getAllZipCodes(),
  ]);

  const countyPages = Math.ceil(counties.length / PAGE_SIZE);
  const cityPages = Math.ceil(cities.length / PAGE_SIZE);
  const zipPages = Math.ceil(zips.length / PAGE_SIZE);

  const sitemaps: string[] = [
    `${SITE}/sitemap-pages.xml`,
    `${SITE}/sitemap-states.xml`,
    ...Array.from({ length: countyPages }, (_, i) => `${SITE}/sitemap-counties-${i}.xml`),
    ...Array.from({ length: cityPages }, (_, i) => `${SITE}/sitemap-cities-${i}.xml`),
    ...Array.from({ length: zipPages }, (_, i) => `${SITE}/sitemap-zips-${i}.xml`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps.map(loc => `  <sitemap><loc>${loc}</loc><lastmod>${LASTMOD}</lastmod></sitemap>`).join('\n')}
</sitemapindex>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
