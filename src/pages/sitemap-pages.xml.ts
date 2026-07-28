import type { APIRoute } from 'astro';
import { GUIDES } from '../lib/guides';
import { LASTMOD, SITE } from '../lib/site-meta';

// Core static pages + the new /guides hub pages (Étape 5). These were not in
// any sitemap before — this file ADDS them; it removes nothing.
export const GET: APIRoute = async () => {
  const paths: { loc: string; priority: string }[] = [
    { loc: '/', priority: '1.0' },
    { loc: '/guides', priority: '0.8' },
    ...GUIDES.map(g => ({ loc: `/guides/${g.slug}`, priority: '0.7' })),
    { loc: '/about', priority: '0.3' },
    { loc: '/privacy', priority: '0.3' },
  ];

  const urls = paths.map(p =>
    `  <url><loc>${SITE}${p.loc}</loc><lastmod>${LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>${p.priority}</priority></url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
