import { HAZARD_LABELS } from './risk-labels';

// Étape 4 — titles & meta tuned to real search intent ("{place} disaster risk {year}",
// score, FEMA). Year is computed per request (SSR) so it stays current automatically.
// NOTE: only the <title>/<meta> TEXT changes here — URLs, canonicals and routes are
// untouched.

export interface MetaInput {
  type: 'state' | 'county' | 'city' | 'zip';
  /** Display name, already composed (e.g. "Houston", "Autauga County", "New York"). */
  name: string;
  stateName: string;
  stateCode: string;
  score?: number;
  category?: string;
  /** Raw hazard key (e.g. "flood"); converted to a human label internally. */
  topHazard?: string;
  zipCode?: string;
  /** City name for ZIP pages. */
  cityName?: string;
}

function currentYear(): number {
  return new Date().getFullYear();
}

function hazardLabel(h?: string): string {
  if (!h) return '';
  return HAZARD_LABELS[h] ?? h.replace(/_/g, ' ');
}

export function generateMetaTitle(input: MetaInput): string {
  const y = currentYear();
  const scoreStr = input.score != null ? `: ${input.score.toFixed(1)}/10` : '';

  if (input.type === 'zip') {
    // e.g. "ZIP 10001 NY Disaster Risk 2026: 7.6/10 (FEMA)"
    return `ZIP ${input.zipCode} ${input.stateCode} Disaster Risk ${y}${scoreStr} (FEMA)`;
  }
  if (input.type === 'city' || input.type === 'county') {
    // e.g. "Houston, TX Disaster Risk 2026: 6.2/10 (FEMA)"
    //      "Autauga County, AL Disaster Risk 2026: 5.8/10 (FEMA)"
    return `${input.name}, ${input.stateCode} Disaster Risk ${y}${scoreStr} (FEMA)`;
  }
  // state — e.g. "California Disaster Risk 2026: 4.9/10 — FEMA Risk Map"
  return `${input.name} Disaster Risk ${y}${scoreStr} — FEMA Risk Map`;
}

export function generateMetaDescription(input: MetaInput): string {
  const y = currentYear();
  const cat = input.category ?? '';
  const scoreCat = input.score != null ? `${input.score.toFixed(1)}/10${cat ? ` (${cat})` : ''}` : 'available';
  const hz = hazardLabel(input.topHazard);
  const hazardStr = hz ? ` Top hazard: ${hz}.` : '';

  if (input.type === 'zip') {
    const loc = `ZIP ${input.zipCode}${input.cityName ? ` (${input.cityName})` : ''}, ${input.stateName}`;
    return `${loc} natural disaster risk for ${y}: ${scoreCat}.${hazardStr} FEMA flood, wildfire, quake & storm scores. Free.`;
  }
  if (input.type === 'city') {
    return `${input.name}, ${input.stateName} natural disaster risk for ${y}: ${scoreCat}.${hazardStr} FEMA flood, wildfire, quake & storm scores. Free.`;
  }
  if (input.type === 'county') {
    return `${input.name}, ${input.stateName} natural disaster risk for ${y}: ${scoreCat}.${hazardStr} FEMA flood, wildfire, earthquake & storm scores.`;
  }
  // state
  return `${input.name} natural disaster risk map for ${y}: ${scoreCat}. Compare FEMA flood, wildfire, earthquake, tornado & hurricane risk by county.`;
}
