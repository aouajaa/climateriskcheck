import type { APIRoute } from 'astro';
import { getAllCountySlugs, getAllCitySlugs, getAllZipCodes } from '../lib/db';
import { LASTMOD, SITE } from '../lib/site-meta';

const PAGE_SIZE = 5000;

export const GET: APIRoute = async () => {
  const [counties, cities, zips] = await Promise.all([
    getAllCountySlugs(),
    getAllCitySlugs(),
    getAllZipCodes(),
  ]);
  const countyCount = counties.length;
  const cityCount = cities.length;
  const zipCount = zips.length;

  const countyPages = Math.ceil(countyCount / PAGE_SIZE);
  const cityPages = Math.ceil(cityCount / PAGE_SIZE);
  const zipPages = Math.ceil(zipCount / PAGE_SIZE);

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
