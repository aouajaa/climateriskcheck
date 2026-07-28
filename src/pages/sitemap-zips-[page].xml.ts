import type { APIRoute } from 'astro';
import { getAllZipCodes } from '../lib/db';
import { LASTMOD, SITE } from '../lib/site-meta';

const PAGE_SIZE = 5000;

export const GET: APIRoute = async ({ params }) => {
  const page = parseInt(params.page ?? '0', 10);
  const zips = await getAllZipCodes();
  const slice = zips.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const urls = slice.map(({ zip_code }) =>
    `  <url><loc>${SITE}/zip/${zip_code}</loc><lastmod>${LASTMOD}</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
