# ClimateRiskCheck — Project Status

## Site Info
- **Domain**: www.climateriskcheck.com
- **Cloudflare Pages URL**: https://65d32cce.climateriskcheck.pages.dev
- **Alias**: https://master.climateriskcheck.pages.dev
- **Project name**: climateriskcheck

## Tech Stack
- **Framework**: Astro (SSR, output: server)
- **Adapter**: @astrojs/cloudflare
- **Database**: Cloudflare D1 (SQLite)
- **Styling**: Tailwind CSS
- **Deployment**: Cloudflare Pages

## Cloudflare D1 Database
- **Database name**: climateriskcheck
- **Database ID**: ed7f9005-d9a7-419b-b705-5abc480e8df1
- **Size**: 28.87 MB
- **Data**:
  - locations: 65,166 rows (states, counties, cities, ZIP codes)
  - risk_summary: 65,166 rows (FEMA risk scores)

## Pages (65,000+)
- `/` — Homepage with search + state list
- `/risk/[state]` — State pages (51 states)
- `/risk/[state]/[county]-county` — County pages (3,226 counties)
- `/risk/[state]/[city]` — City pages (28,107 cities)
- `/zip/[zipcode]` — ZIP code pages (33,782 ZIPs)
- `/search` — Search page
- `/about` — About page
- `/privacy` — Privacy policy
- `/sitemap-index.xml` — Sitemap index

## DNS Config (Namecheap)
- **Nameservers**: isaac.ns.cloudflare.com / pola.ns.cloudflare.com
- **CNAME**: www → climateriskcheck.pages.dev
- **TXT**: @ → google-site-verification=B6nkVrWF6ESMPK_8K67dDWxvwfHPLBgyN7a6aJGa-FI

## DNS Status
- Nameservers transferred to Cloudflare ✅
- www.climateriskcheck.com — propagation en cours ⏳
- climateriskcheck.com — propagation en cours ⏳

## Google Search Console
- Domain: climateriskcheck.com
- Verification: TXT record ajouté ✅
- Sitemap: à soumettre une fois le domaine actif

## Things to verify
1. Homepage loads correctly
2. State page works: /risk/california
3. County page works: /risk/california/alpine-county
4. City page works: /risk/california/arnold
5. ZIP page works: /zip/90210
6. Search works: /search?q=Austin
7. Sitemap accessible: /sitemap-index.xml
8. www.climateriskcheck.com resolves correctly
9. D1 database returns data on all pages
10. No 404 errors on city/county/ZIP pages
