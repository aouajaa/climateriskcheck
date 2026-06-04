import type { APIRoute } from 'astro';
import { getAllCountySlugs } from '../lib/db';

const SITE = 'https://www.climateriskcheck.com';
const PAGE_SIZE = 5000;

export const GET: APIRoute = async ({ params }) => {
  const page = parseInt(params.page ?? '0', 10);
  const slugs = await getAllCountySlugs();
  const slice = slugs.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const urls = slice.map(({ full_slug }) =>
    `  <url><loc>${SITE}/risk/${full_slug}</loc><changefreq>monthly</changefreq><priority>0.7</priority></url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
