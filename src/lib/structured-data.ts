/**
 * Structured-data (JSON-LD) builders — Étape 3.
 * ADDITIVE ONLY: these produce extra JSON-LD nodes that sit alongside the
 * existing WebPage/Place node already emitted by each page. Nothing here
 * replaces or removes existing markup.
 */
import type { LocationRow, RiskSummaryRow } from './db';
import { HAZARD_LABELS } from './risk-labels';

const SITE = 'https://www.climateriskcheck.com';

type Crumb = { label: string; href?: string };

function hazardLabel(h?: string | null): string {
  if (!h) return '';
  return HAZARD_LABELS[h] ?? h.replace(/_/g, ' ');
}

/** BreadcrumbList built from the same crumbs passed to <Breadcrumb>. */
export function buildBreadcrumbList(crumbs: Crumb[], pageUrl: string) {
  const items = [
    { name: 'Home', url: `${SITE}/` },
    ...crumbs.map(c => ({
      name: c.label,
      url: c.href ? `${SITE}${c.href}` : pageUrl,
    })),
  ];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

/**
 * FAQPage with 2–3 Q/A generated from the location's real risk data.
 * `label` is the human display name (e.g. "Abbeville, Alabama" or "ZIP 36310").
 */
export function buildFAQPage(
  label: string,
  stateName: string,
  summary: RiskSummaryRow,
) {
  const score = summary.overall_score.toFixed(1);
  const cat = summary.risk_category;
  const h1 = hazardLabel(summary.top_hazard_1);
  const nat = summary.national_avg_score.toFixed(1);
  const cmp =
    summary.overall_score > summary.national_avg_score + 0.5 ? 'higher than'
    : summary.overall_score < summary.national_avg_score - 0.5 ? 'lower than'
    : 'about the same as';

  const qa: { q: string; a: string }[] = [
    {
      q: `What is the natural disaster risk in ${label}?`,
      a: `${label} has an overall natural disaster risk score of ${score} out of 10, rated ${cat} by FEMA's National Risk Index.${h1 ? ` Its most significant hazard is ${h1}.` : ''}`,
    },
  ];
  if (h1) {
    const top3 = [summary.top_hazard_1, summary.top_hazard_2, summary.top_hazard_3]
      .filter(Boolean).map(h => hazardLabel(h));
    qa.push({
      q: `What natural hazards affect ${label}?`,
      a: `The leading natural hazards for ${label} are ${top3.join(', ')}. These rankings come from FEMA National Risk Index data for the surrounding county.`,
    });
  }
  qa.push({
    q: `How does the disaster risk in ${label} compare to the rest of the US?`,
    a: `${label}'s risk score of ${score}/10 is ${cmp} the U.S. national average of ${nat}/10. ${stateName} residents can use this to gauge relative exposure to natural hazards.`,
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: qa.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

/** Dataset node declaring the FEMA National Risk Index as the data source. */
export function buildDataset(label: string, pageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: `Natural disaster risk scores for ${label} — FEMA National Risk Index`,
    description: `FEMA National Risk Index natural hazard risk scores for ${label}, covering 18 hazard types including flood, wildfire, earthquake, tornado, and hurricane risk, normalized 1–10.`,
    url: pageUrl,
    isAccessibleForFree: true,
    creator: {
      '@type': 'GovernmentOrganization',
      name: 'Federal Emergency Management Agency (FEMA)',
      url: 'https://www.fema.gov',
    },
    isBasedOn: 'https://hazards.fema.gov/nri/',
    license: 'https://www.fema.gov/about/openfema/terms-conditions',
    keywords: [
      'natural disaster risk', 'FEMA National Risk Index', 'flood risk',
      'wildfire risk', 'earthquake risk', 'tornado risk', 'hurricane risk',
    ],
  };
}

/** Place node with geo coordinates and (optionally) population. */
export function buildPlace(location: LocationRow, label: string) {
  const place: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: label,
    address: {
      '@type': 'PostalAddress',
      addressRegion: location.state_code,
      addressCountry: 'US',
      ...(location.city_name ? { addressLocality: location.city_name } : {}),
      ...(location.zip_code ? { postalCode: location.zip_code } : {}),
    },
  };
  if (location.latitude != null && location.longitude != null) {
    place.geo = {
      '@type': 'GeoCoordinates',
      latitude: location.latitude,
      longitude: location.longitude,
    };
  }
  if (location.population && location.population > 0) {
    place.additionalProperty = {
      '@type': 'PropertyValue',
      name: 'population',
      value: location.population,
    };
  }
  return place;
}
