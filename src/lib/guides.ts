// Étape 5 — hub pages config. Each guide is a data-driven ranking page served
// at /guides/{slug}, linking to existing deep pages only. New URL namespace
// (/guides/*) — no collision with existing routes.

export interface GuideConfig {
  slug: string;
  /** Human title (also drives <title>). */
  title: string;
  h1: string;
  metaDescription: string;
  /** Intro paragraph shown above the ranked list. */
  intro: string;
  entityType: 'city' | 'county';
  column: string;
  order: 'ASC' | 'DESC';
  limit: number;
  minPopulation: number;
  /** Column header label for the ranked metric. */
  metricLabel: string;
}

const YEAR = () => new Date().getFullYear();

export const GUIDES: GuideConfig[] = [
  {
    slug: 'highest-risk-counties',
    title: `Highest Natural Disaster Risk Counties in the US (${YEAR()})`,
    h1: 'US Counties With the Highest Natural Disaster Risk',
    metaDescription: `The US counties with the highest FEMA natural disaster risk scores for ${YEAR()}. Ranked by overall National Risk Index score across all 18 hazards.`,
    intro: `These counties carry the highest overall natural disaster risk in the United States according to FEMA's National Risk Index, which combines 18 hazard types with social vulnerability and community resilience. Scores are normalized 1–10. Click any county to see its full hazard breakdown.`,
    entityType: 'county', column: 'overall_score', order: 'DESC', limit: 50, minPopulation: 0,
    metricLabel: 'Overall risk',
  },
  {
    slug: 'safest-counties',
    title: `Safest Counties From Natural Disasters in the US (${YEAR()})`,
    h1: 'Safest US Counties From Natural Disasters',
    metaDescription: `US counties with the lowest FEMA natural disaster risk for ${YEAR()}. The safest places ranked by National Risk Index score. Free FEMA data.`,
    intro: `These counties have the lowest overall natural disaster risk in the country per FEMA's National Risk Index. Lower scores reflect fewer and less severe natural hazards. Note that low risk is never zero risk — click any county for its full profile.`,
    entityType: 'county', column: 'overall_score', order: 'ASC', limit: 50, minPopulation: 5000,
    metricLabel: 'Overall risk',
  },
  {
    slug: 'highest-risk-cities',
    title: `Highest Natural Disaster Risk Cities in the US (${YEAR()})`,
    h1: 'US Cities With the Highest Natural Disaster Risk',
    metaDescription: `Major US cities with the highest FEMA natural disaster risk for ${YEAR()}, ranked by National Risk Index score. Flood, wildfire, quake & storm data.`,
    intro: `Among larger US cities (population 50,000+), these face the highest overall natural disaster risk according to FEMA's National Risk Index. City scores inherit county-level FEMA data. Click any city for its full hazard breakdown and local factors.`,
    entityType: 'city', column: 'overall_score', order: 'DESC', limit: 50, minPopulation: 50000,
    metricLabel: 'Overall risk',
  },
  {
    slug: 'safest-cities',
    title: `Safest Cities From Natural Disasters in the US (${YEAR()})`,
    h1: 'Safest US Cities From Natural Disasters',
    metaDescription: `The safest larger US cities from natural disasters for ${YEAR()}, ranked by lowest FEMA National Risk Index score. Free FEMA-sourced data.`,
    intro: `Among US cities with 50,000+ residents, these carry the lowest overall natural disaster risk per FEMA's National Risk Index. They combine relatively few severe hazards with lower exposure. Click any city to review its complete risk profile.`,
    entityType: 'city', column: 'overall_score', order: 'ASC', limit: 50, minPopulation: 50000,
    metricLabel: 'Overall risk',
  },
  {
    slug: 'highest-flood-risk-counties',
    title: `Highest Flood Risk Counties in the US (${YEAR()})`,
    h1: 'US Counties With the Highest Flood Risk',
    metaDescription: `US counties with the highest FEMA flooding risk for ${YEAR()}. Ranked by National Risk Index riverine flood score. Check your county's flood risk free.`,
    intro: `These counties face the highest riverine flooding risk in the US per FEMA's National Risk Index. Flood risk reflects both the frequency of flooding and the potential consequences to people and property. Standard homeowners insurance does not cover flood damage.`,
    entityType: 'county', column: 'flood_score', order: 'DESC', limit: 50, minPopulation: 0,
    metricLabel: 'Flood risk',
  },
  {
    slug: 'highest-wildfire-risk-counties',
    title: `Highest Wildfire Risk Counties in the US (${YEAR()})`,
    h1: 'US Counties With the Highest Wildfire Risk',
    metaDescription: `US counties with the highest FEMA wildfire risk for ${YEAR()}, ranked by National Risk Index score. See where wildfire danger is greatest. Free.`,
    intro: `These counties carry the highest wildfire risk in the country according to FEMA's National Risk Index, driven by fire-prone vegetation, dry seasonal conditions, and wind patterns. Click any county to see its wildfire score alongside 17 other hazards.`,
    entityType: 'county', column: 'wildfire_score', order: 'DESC', limit: 50, minPopulation: 0,
    metricLabel: 'Wildfire risk',
  },
  {
    slug: 'highest-tornado-risk-counties',
    title: `Highest Tornado Risk Counties in the US (${YEAR()})`,
    h1: 'US Counties With the Highest Tornado Risk',
    metaDescription: `US counties with the highest FEMA tornado risk for ${YEAR()}, ranked by National Risk Index score. Tornado Alley and beyond. Free FEMA data.`,
    intro: `These counties face the highest tornado risk in the US per FEMA's National Risk Index. Many sit within Tornado Alley, where warm, moist air collides with cool, dry air to spawn severe supercell thunderstorms. Click any county for its full hazard profile.`,
    entityType: 'county', column: 'tornado_score', order: 'DESC', limit: 50, minPopulation: 0,
    metricLabel: 'Tornado risk',
  },
  {
    slug: 'highest-hurricane-risk-counties',
    title: `Highest Hurricane Risk Counties in the US (${YEAR()})`,
    h1: 'US Counties With the Highest Hurricane Risk',
    metaDescription: `US counties with the highest FEMA hurricane risk for ${YEAR()}, ranked by National Risk Index score. Gulf & Atlantic coast exposure. Free data.`,
    intro: `These counties carry the highest hurricane risk in the country according to FEMA's National Risk Index. Most line the Gulf and Atlantic coasts, exposed to storm surge, high winds, and flooding rainfall during the June–November season.`,
    entityType: 'county', column: 'hurricane_score', order: 'DESC', limit: 50, minPopulation: 0,
    metricLabel: 'Hurricane risk',
  },
  {
    slug: 'highest-earthquake-risk-counties',
    title: `Highest Earthquake Risk Counties in the US (${YEAR()})`,
    h1: 'US Counties With the Highest Earthquake Risk',
    metaDescription: `US counties with the highest FEMA earthquake risk for ${YEAR()}, ranked by National Risk Index score. Seismic hazard zones. Free FEMA data.`,
    intro: `These counties face the highest earthquake risk in the US per FEMA's National Risk Index, sitting on or near active fault systems capable of damaging ground shaking. Standard homeowners insurance excludes earthquake damage. Click any county for details.`,
    entityType: 'county', column: 'earthquake_score', order: 'DESC', limit: 50, minPopulation: 0,
    metricLabel: 'Earthquake risk',
  },
  {
    slug: 'highest-heat-risk-counties',
    title: `Highest Extreme Heat Risk Counties in the US (${YEAR()})`,
    h1: 'US Counties With the Highest Extreme Heat Risk',
    metaDescription: `US counties with the highest FEMA extreme heat risk for ${YEAR()}, ranked by National Risk Index score. Where heat waves hit hardest. Free.`,
    intro: `These counties carry the highest extreme heat risk in the country according to FEMA's National Risk Index. Rising summer temperatures pose serious health risks, especially for the elderly and outdoor workers. Click any county for its full hazard breakdown.`,
    entityType: 'county', column: 'heat_score', order: 'DESC', limit: 50, minPopulation: 0,
    metricLabel: 'Heat risk',
  },
  {
    slug: 'highest-drought-risk-counties',
    title: `Highest Drought Risk Counties in the US (${YEAR()})`,
    h1: 'US Counties With the Highest Drought Risk',
    metaDescription: `US counties with the highest FEMA drought risk for ${YEAR()}, ranked by National Risk Index score. Water-stressed regions. Free FEMA data.`,
    intro: `These counties face the highest drought risk in the US per FEMA's National Risk Index. Prolonged dry periods deplete water supplies, devastate agriculture, and raise wildfire danger. Click any county to see how drought compares to its other hazards.`,
    entityType: 'county', column: 'drought_score', order: 'DESC', limit: 50, minPopulation: 0,
    metricLabel: 'Drought risk',
  },
  {
    slug: 'highest-coastal-flood-risk-counties',
    title: `Highest Coastal Flood Risk Counties in the US (${YEAR()})`,
    h1: 'US Counties With the Highest Coastal Flood Risk',
    metaDescription: `US counties with the highest FEMA coastal flooding risk for ${YEAR()}, ranked by National Risk Index score. Storm surge & tidal flood zones.`,
    intro: `These counties carry the highest coastal flooding risk in the country according to FEMA's National Risk Index, exposed to storm surge, tidal flooding, and wave action during major coastal storms. Sea-level rise is gradually increasing these risks.`,
    entityType: 'county', column: 'coastal_flood_score', order: 'DESC', limit: 50, minPopulation: 0,
    metricLabel: 'Coastal flood risk',
  },
];

export function getGuide(slug: string): GuideConfig | undefined {
  return GUIDES.find(g => g.slug === slug);
}
