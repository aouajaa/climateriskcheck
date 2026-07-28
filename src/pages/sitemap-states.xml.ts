import type { APIRoute } from 'astro';
import { getAllStates } from '../lib/db';
import { LASTMOD, SITE } from '../lib/site-meta';

export const GET: APIRoute = async () => {
  const states = await getAllStates();

  const urls = states.map(s =>
    `  <url><loc>${SITE}/risk/${s.slug}</loc><lastmod>${LASTMOD}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
