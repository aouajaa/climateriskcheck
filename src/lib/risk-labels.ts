export const HAZARD_LABELS: Record<string, string> = {
  flood:         'Riverine Flooding',
  earthquake:    'Earthquake',
  wildfire:      'Wildfire',
  tornado:       'Tornado',
  hurricane:     'Hurricane',
  wind:          'Strong Wind',
  hail:          'Hail',
  drought:       'Drought',
  heat:          'Extreme Heat',
  winter:        'Winter Weather',
  lightning:     'Lightning',
  landslide:     'Landslide',
  tsunami:       'Tsunami',
  volcano:       'Volcanic Activity',
  avalanche:     'Avalanche',
  coastal_flood: 'Coastal Flooding',
  cold_wave:     'Cold Wave',
  ice_storm:     'Ice Storm',
};

export const HAZARD_ICONS: Record<string, string> = {
  flood:         '🌊',
  earthquake:    '🌍',
  wildfire:      '🔥',
  tornado:       '🌪️',
  hurricane:     '🌀',
  wind:          '💨',
  hail:          '🧊',
  drought:       '☀️',
  heat:          '🌡️',
  winter:        '❄️',
  lightning:     '⚡',
  landslide:     '⛰️',
  tsunami:       '🌊',
  volcano:       '🌋',
  avalanche:     '🏔️',
  coastal_flood: '🏖️',
  cold_wave:     '🥶',
  ice_storm:     '🧊',
};

export function scoreToColor(score: number): string {
  if (score >= 8.0) return '#dc2626'; // red-600
  if (score >= 6.0) return '#ea580c'; // orange-600
  if (score >= 4.0) return '#ca8a04'; // yellow-600
  if (score >= 2.0) return '#16a34a'; // green-600
  return '#2563eb';                    // blue-600 (very low)
}

export function scoreToTextColor(score: number): string {
  if (score >= 8.0) return 'text-red-600';
  if (score >= 6.0) return 'text-orange-600';
  if (score >= 4.0) return 'text-yellow-600';
  if (score >= 2.0) return 'text-green-600';
  return 'text-blue-600';
}

export function scoreToBgColor(score: number): string {
  if (score >= 8.0) return 'bg-red-50 border-red-200';
  if (score >= 6.0) return 'bg-orange-50 border-orange-200';
  if (score >= 4.0) return 'bg-yellow-50 border-yellow-200';
  if (score >= 2.0) return 'bg-green-50 border-green-200';
  return 'bg-blue-50 border-blue-200';
}

export function categoryDescription(category: string): string {
  const map: Record<string, string> = {
    'Very High': 'This area faces significantly elevated natural disaster risk compared to most of the US. Review your insurance coverage carefully.',
    'High':      'Above-average natural disaster risk. Several hazards pose meaningful threats. Ensure adequate home and property insurance.',
    'Moderate':  'Average natural disaster risk for the United States. Standard homeowners insurance typically covers common hazards here.',
    'Low':       'Below-average natural disaster risk. Fewer and less severe natural hazards affect this area.',
    'Very Low':  'Among the safest areas in the country for natural disasters. Minimal risk from most natural hazards.',
  };
  return map[category] ?? '';
}
