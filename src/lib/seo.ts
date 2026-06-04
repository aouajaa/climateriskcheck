export function generateMetaTitle(
  type: string,
  name: string,
  stateName?: string,
  zipCode?: string
): string {
  if (type === 'zip') {
    return `Natural Disaster Risk — ZIP Code ${zipCode} | ClimateRiskCheck`;
  }
  if (type === 'city') {
    return `Natural Disaster Risk in ${name}, ${stateName} | ClimateRiskCheck`;
  }
  if (type === 'county') {
    return `Natural Disaster Risk in ${name} County, ${stateName} | ClimateRiskCheck`;
  }
  if (type === 'state') {
    return `Natural Disaster Risk in ${name} | ClimateRiskCheck`;
  }
  return 'Natural Disaster Risk by Location | ClimateRiskCheck';
}

export function generateMetaDescription(
  type: string,
  name: string,
  stateName: string,
  score: number,
  category: string,
  topHazard?: string
): string {
  const hazardStr = topHazard ? ` Top hazard: ${topHazard}.` : '';
  if (type === 'zip' || type === 'city') {
    return `Natural disaster risk score for ${name}, ${stateName}: ${score}/10 (${category}).${hazardStr} Flood, earthquake, wildfire, tornado risk data from FEMA. Free lookup.`;
  }
  if (type === 'county') {
    return `${name} County, ${stateName} natural disaster risk: ${score}/10 (${category}).${hazardStr} FEMA-sourced flood, earthquake, wildfire, tornado, hurricane risk scores.`;
  }
  return `Natural disaster risk scores for all cities and counties in ${name}. FEMA data: flood, earthquake, wildfire, tornado, hurricane risk ratings.`;
}
