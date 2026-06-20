import type { LocationRow, RiskSummaryRow } from './db';

// Deterministic variation: same city always gets same content, different cities differ
function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return h;
}

function pick<T>(arr: T[], seed: number, offset = 0): T {
  return arr[Math.abs(seed + offset) % arr.length];
}

// --- Climate context per state ---
const STATE_CLIMATE: Record<string, { label: string; detail: string; season: string }> = {
  AK: { label: 'subarctic', detail: 'subarctic conditions with extreme cold winters and brief summers', season: 'severe winter storms' },
  AL: { label: 'humid subtropical', detail: 'hot, humid summers and mild winters typical of the Deep South', season: 'an active spring tornado season' },
  AR: { label: 'humid subtropical', detail: 'hot, humid summers and frequent severe thunderstorm activity', season: 'a volatile spring storm season' },
  AZ: { label: 'desert', detail: 'intense summer heat and very low annual precipitation', season: 'a summer monsoon season bringing flash flood risk' },
  CA: { label: 'Mediterranean', detail: 'dry summers and mild, wet winters with pronounced drought cycles', season: 'a critical fire season from late summer through fall' },
  CO: { label: 'semi-arid continental', detail: 'dry air, significant mountain snowfall, and rapid weather changes', season: 'dramatic spring snowstorms and summer hailstorms' },
  CT: { label: 'humid continental', detail: 'cold winters, warm summers, and four well-defined seasons', season: 'nor\'easter storms and coastal flooding in winter' },
  DE: { label: 'humid subtropical', detail: 'moderately hot summers and mild winters with coastal storm exposure', season: 'nor\'easter and tropical storm threats' },
  FL: { label: 'tropical', detail: 'warm temperatures year-round and high humidity', season: 'a June–November hurricane season that defines the risk landscape' },
  GA: { label: 'humid subtropical', detail: 'hot, humid summers and relatively mild winters', season: 'an active tornado and severe thunderstorm season in spring' },
  HI: { label: 'tropical', detail: 'warm temperatures moderated by trade winds and high volcanic terrain', season: 'elevated rainfall from November through March' },
  IA: { label: 'humid continental', detail: 'cold winters, hot summers, and frequent severe weather', season: 'a tornado-active spring season' },
  ID: { label: 'semi-arid', detail: 'dry summers, cold winters, and significant wildfire risk', season: 'a high fire danger period from July through September' },
  IL: { label: 'humid continental', detail: 'bitterly cold winters and hot, humid summers', season: 'a severe thunderstorm and tornado season each spring' },
  IN: { label: 'humid continental', detail: 'cold winters and warm, humid summers with variable severe weather', season: 'spring tornado risk across the state' },
  KS: { label: 'semi-arid continental', detail: 'hot summers, cold winters, and exposure at the heart of Tornado Alley', season: 'one of the most intense tornado seasons in the world, peaking in May and June' },
  KY: { label: 'humid subtropical', detail: 'hot, humid summers and cold winters with ice storm risk', season: 'recurring winter ice storm events' },
  LA: { label: 'humid subtropical', detail: 'very hot summers, mild winters, and exceptionally high humidity', season: 'a lengthy hurricane and tropical storm season' },
  MA: { label: 'humid continental', detail: 'cold winters with heavy snowfall and warm summers', season: 'nor\'easter storms bringing heavy snow and coastal flooding' },
  MD: { label: 'humid subtropical', detail: 'warm summers, mild winters, and coastal storm exposure', season: 'tropical storm and nor\'easter impacts' },
  ME: { label: 'humid continental', detail: 'long, harsh winters and brief summers with heavy snowfall', season: 'powerful nor\'easter blizzards' },
  MI: { label: 'humid continental', detail: 'severe winters amplified by lake-effect snow and warm, humid summers', season: 'intense lake-effect snowstorms off Lake Michigan and Lake Erie' },
  MN: { label: 'continental', detail: 'some of the harshest winters in the lower 48 and warm summers', season: 'severe blizzards and spring tornado outbreaks' },
  MO: { label: 'humid continental', detail: 'hot summers, cold winters, and collision of multiple air masses', season: 'year-round severe weather including tornadoes, ice storms, and floods' },
  MS: { label: 'humid subtropical', detail: 'very hot, humid summers and mild winters', season: 'overlapping tornado and hurricane seasons' },
  MT: { label: 'semi-arid', detail: 'cold winters, dry summers, and extreme temperature swings', season: 'rapid chinook wind events and spring flooding' },
  NC: { label: 'humid subtropical', detail: 'hot, humid summers and four distinct seasons', season: 'a hurricane and tropical storm season affecting the coast' },
  ND: { label: 'continental', detail: 'extremely cold winters and short, warm summers with prairie wind exposure', season: 'severe blizzards and spring flooding' },
  NE: { label: 'semi-arid continental', detail: 'hot summers, cold winters, and open-terrain wind exposure', season: 'one of the most tornado-active spring seasons in the central US' },
  NH: { label: 'humid continental', detail: 'long, cold winters and brief, warm summers', season: 'heavy nor\'easter snowstorms' },
  NJ: { label: 'humid subtropical', detail: 'warm summers, cold winters, and significant coastal storm exposure', season: 'nor\'easters, coastal flooding, and tropical storm threats' },
  NM: { label: 'semi-arid', detail: 'hot, dry summers and cold winters with dramatic elevation variation', season: 'a late-summer monsoon season with flash flood risk' },
  NV: { label: 'desert', detail: 'extreme summer heat and very low precipitation', season: 'intense heat waves in summer' },
  NY: { label: 'humid continental', detail: 'cold winters, warm summers, and significant regional climate variation', season: 'nor\'easters and lake-effect snowstorms' },
  OH: { label: 'humid continental', detail: 'cold winters with lake-effect snow in the north and warm, humid summers', season: 'spring tornado risk and winter ice storms' },
  OK: { label: 'semi-arid', detail: 'hot summers, variable winters, and exposure at the center of Tornado Alley', season: 'a globally significant tornado season that peaks in spring' },
  OR: { label: 'oceanic', detail: 'mild, wet winters on the coast and semi-arid conditions inland', season: 'a high wildfire risk period in the dry summer months' },
  PA: { label: 'humid continental', detail: 'cold winters, warm summers, and four distinct seasons', season: 'nor\'easter exposure and spring river flooding' },
  RI: { label: 'humid continental', detail: 'cold winters with coastal influence and warm summers', season: 'nor\'easter and coastal flooding events' },
  SC: { label: 'humid subtropical', detail: 'hot, humid summers and mild winters', season: 'an active hurricane season with direct storm threat to the coastline' },
  SD: { label: 'semi-arid continental', detail: 'harsh winters, hot summers, and significant seasonal variation', season: 'severe blizzards and spring flooding' },
  TN: { label: 'humid subtropical', detail: 'hot summers, mild winters, and transitional weather patterns', season: 'tornado risk in both spring and fall' },
  TX: { label: 'diverse', detail: 'an exceptionally varied climate from humid subtropical in the east to desert in the west', season: 'overlapping tornado, hurricane, flood, and drought seasons' },
  UT: { label: 'semi-arid', detail: 'dry conditions, hot summers, and heavy mountain snowfall', season: 'significant avalanche risk in mountain terrain each winter' },
  VA: { label: 'humid subtropical', detail: 'hot, humid summers and four distinct seasons', season: 'hurricane and nor\'easter exposure' },
  VT: { label: 'humid continental', detail: 'long, snowy winters and cool summers', season: 'nor\'easters and spring flooding from snowmelt' },
  WA: { label: 'oceanic', detail: 'mild, rainy winters west of the Cascades and semi-arid conditions to the east', season: 'a critical wildfire period in eastern Washington each summer' },
  WI: { label: 'humid continental', detail: 'long, cold winters with lake-effect snow and warm summers', season: 'severe blizzards and spring tornado outbreaks' },
  WV: { label: 'humid continental', detail: 'cold winters, warm summers, and mountainous terrain that intensifies flooding', season: 'flash flooding and winter storms' },
  WY: { label: 'semi-arid', detail: 'high winds, cold winters, and significant snowfall at elevation', season: 'blizzards and rapid weather changes' },
  DC: { label: 'humid subtropical', detail: 'hot, humid summers and cold winters with nor\'easter exposure', season: 'coastal storm and flooding events' },
};

// --- Per-hazard detail sentences ---
const HAZARD_SENTENCES: Record<string, string[]> = {
  flood: [
    'Riverine flooding drives much of the local risk, with heavy or sustained rainfall capable of rapidly elevating streams and rivers that run through the area.',
    'The threat of riverine flooding is the primary driver of natural hazard risk here, with low-lying areas near waterways facing recurring inundation during major rain events.',
    'Flood risk from local rivers and streams is the foremost natural hazard concern, amplified by the region\'s topography and periodic intense precipitation events.',
  ],
  earthquake: [
    'Seismic activity is the dominant hazard, with the community situated in or near an active tectonic zone capable of producing damaging ground shaking.',
    'The area\'s position within a seismically active region makes earthquake preparedness a top priority for residents and property owners alike.',
    'Earthquake risk stands out in the local hazard profile, driven by proximity to fault systems with a history of significant ground movement.',
  ],
  wildfire: [
    'Wildfire is the primary natural hazard, driven by dry seasonal conditions, fire-prone vegetation, and the wind patterns that can spread flames rapidly across the landscape.',
    'The threat of wildfire dominates the local risk environment, with hot, dry summers and abundant fuel creating dangerous fire conditions each year.',
    'Fire risk is the leading concern in the area, where seasonal drought and combustible vegetation combine to create a high-risk wildfire environment.',
  ],
  tornado: [
    'Tornado activity is the top natural hazard risk, with the region lying in a corridor where warm, moist air frequently clashes with dry, cool air masses to spawn severe supercell thunderstorms.',
    'The area faces significant tornado risk, positioned where atmospheric conditions regularly generate severe rotating thunderstorms capable of producing violent tornadoes.',
    'Tornadoes represent the primary threat to life and property here, with the local geography placing the community squarely in a high-frequency severe weather corridor.',
  ],
  hurricane: [
    'Hurricane and tropical storm exposure tops the local risk profile, with the community vulnerable to storm surge, high sustained winds, and flooding rainfall during the June–November season.',
    'Tropical cyclones are the dominant hazard, with the area facing threats from both direct landfalling hurricanes and the outer rain bands and storm surge of systems making landfall nearby.',
    'Hurricane risk defines the natural hazard environment here, requiring residents to maintain seasonal preparedness plans and insurance coverage for wind and flood damage.',
  ],
  wind: [
    'High-wind events from severe thunderstorms and derechos are the leading hazard, with damaging gusts capable of downing trees and causing widespread structural damage.',
    'Strong wind is the primary natural hazard, with the area exposed to downburst winds from convective storms that can exceed 80 mph and cause hurricane-level localized damage.',
    'Wind damage from severe weather systems tops the local risk profile, with open terrain and frequent storm activity amplifying exposure to destructive gusts.',
  ],
  hail: [
    'Large hail is the dominant natural hazard, with supercell thunderstorms regularly producing damaging hailstones capable of destroying crops, vehicles, and roofs.',
    'Hailstorm risk tops the local hazard profile, driven by frequent severe thunderstorm development that produces some of the most property-damaging hail in the country.',
    'Hail is the primary natural disaster concern, with severe storms delivering baseball-sized or larger hailstones that cause significant insured losses each year.',
  ],
  drought: [
    'Drought is the leading natural hazard, with multi-year dry periods capable of depleting water supplies, devastating agriculture, and increasing wildfire risk across the region.',
    'The area faces significant drought exposure, where below-average precipitation over extended periods strains water resources and drives secondary hazards like wildfire and crop failure.',
    'Prolonged drought is the primary hazard risk, shaped by low annual rainfall, high evaporation rates, and increasing temperature trends that deepen and lengthen dry periods.',
  ],
  heat: [
    'Extreme heat is the top natural hazard concern, with summer temperatures regularly reaching dangerous thresholds that pose serious health risks, particularly for elderly and outdoor workers.',
    'The threat of extreme heat dominates the local risk profile, with the area experiencing heat waves that drive heat-related illness and place significant demand on energy infrastructure.',
    'Heat wave risk stands out as the primary natural hazard here, with above-average summer temperatures amplified by urban heat island effects in developed areas.',
  ],
  winter: [
    'Winter weather is the dominant natural hazard, with the area facing heavy snowfall, ice accumulation, and bitter cold that can immobilize infrastructure and create dangerous travel conditions.',
    'Severe winter storms top the local risk profile, bringing blizzard conditions, ice storms, and extreme cold that pose health risks and cause extensive property and infrastructure damage.',
    'The area faces significant winter hazard exposure, with nor\'easters, ice storms, or blizzards regularly challenging transportation networks and power infrastructure.',
  ],
  lightning: [
    'Lightning from frequent convective storms is the leading natural hazard, with above-average strike density creating risks for outdoor activities, trees, and sensitive infrastructure.',
    'High lightning activity is the primary natural hazard concern, driven by frequent severe thunderstorm development that produces dense ground strike patterns across the area.',
    'Frequent lightning strikes from an active thunderstorm environment represent the top natural hazard risk, posing safety concerns and causing fire ignitions and power outages.',
  ],
  landslide: [
    'Landslide and debris flow risk tops the local hazard profile, with steep terrain and periodic heavy rainfall creating conditions for rapid slope failure in vulnerable areas.',
    'The area faces significant landslide risk, where mountainous topography and saturated soils during wet periods combine to create hazardous mass movement conditions.',
    'Slope instability and debris flows are the primary natural hazard, driven by a combination of local geology, precipitation intensity, and terrain that creates susceptibility to failure.',
  ],
  coastal_flood: [
    'Coastal flooding is the dominant hazard, with storm surge from tropical systems and nor\'easters capable of inundating low-lying shoreline areas well above normal tidal levels.',
    'The risk of coastal inundation tops the local hazard profile, with the area exposed to storm surge, tidal flooding, and wave action during major coastal storm events.',
    'Coastal flood risk defines the local natural hazard environment, with sea-level rise trends gradually increasing the frequency of tidal flooding events alongside storm surge threats.',
  ],
  cold_wave: [
    'Arctic air outbreaks are the leading natural hazard, with temperature plunges to dangerous lows capable of causing hypothermia and widespread infrastructure failures.',
    'Cold wave events are the primary hazard risk, driven by periodic invasions of Arctic air that drive wind chills to life-threatening levels and stress heating systems.',
    'Extreme cold snaps top the local risk profile, with Arctic front passages causing rapid and severe temperature drops that challenge both infrastructure and outdoor safety.',
  ],
  ice_storm: [
    'Ice storm risk tops the local winter hazard profile, with freezing rain events capable of coating roads, trees, and power lines with ice that causes widespread outages and dangerous travel conditions.',
    'Freezing rain and ice accretion are the primary winter hazard, with glaze ice events capable of downing power lines, snapping tree limbs, and making roads impassable for days.',
    'The area faces significant ice storm exposure, where the thermal profile of the atmosphere during winter storms frequently delivers freezing rain rather than snow.',
  ],
  tsunami: [
    'Tsunami risk is the primary coastal hazard, driven by the area\'s proximity to seismically active offshore zones capable of generating ocean waves that inundate low-lying coastlines.',
    'The threat of tsunami inundation tops the local coastal risk profile, requiring residents in low-lying areas to maintain awareness of evacuation routes and warning systems.',
    'Coastal tsunami exposure is the dominant hazard concern, with the regional tectonic environment capable of generating both local and distant-source tsunami waves.',
  ],
  volcano: [
    'Volcanic activity is the foremost natural hazard, with the area situated near active volcanic systems capable of producing lava flows, ashfall, and pyroclastic hazards.',
    'The threat from nearby active volcanoes tops the local risk profile, with potential hazards including ash fall that disrupts air travel and agriculture, and lava that threatens infrastructure.',
    'Volcanic hazard exposure defines the local risk environment, driven by proximity to one of the most active volcanic systems in the United States.',
  ],
  avalanche: [
    'Avalanche risk is the dominant natural hazard, with steep mountain terrain and heavy seasonal snowpack creating conditions for dangerous snow slides in and around the area.',
    'Snow avalanche exposure tops the local risk profile, with the area\'s mountain setting and annual snowfall loading producing regular avalanche cycles on steep slopes.',
    'The threat of avalanche is the primary natural hazard here, with winter snowpack instability on mountain terrain posing risks to roads, structures, and outdoor recreation activities.',
  ],
};

// --- Geographic context from lat/lon ---
function getGeoContext(lat?: number, lon?: number, stateCode?: string): string {
  if (stateCode === 'HI') return 'in the Hawaiian archipelago in the central Pacific';
  if (stateCode === 'AK') return 'in Alaska, the northernmost U.S. state';
  if (!lat || !lon) return 'in the United States';

  if (lon < -116 && lat > 44) return 'in the Pacific Northwest';
  if (lon < -116 && lat > 35) return 'in the western mountain region near the Pacific Coast';
  if (lon < -116) return 'in the southwestern United States with Pacific Coast influence';
  if (lon > -76 && lat > 40) return 'along the northeastern Atlantic Seaboard';
  if (lon > -80 && lat > 35 && lat <= 40) return 'along the mid-Atlantic coast';
  if (lon > -82 && lat < 35) return 'near the Atlantic Coast of the southeastern United States';
  if (lat < 30 && lon < -88) return 'along the Gulf Coast';
  if (lat > 41 && lon > -88 && lon < -76) return 'in the Great Lakes region';
  if (lat > 45) return 'in the northern tier of the continental United States';
  if (lat < 31 && lon < -95) return 'in the South Central United States';
  if (lat < 32) return 'in the Deep South';
  if (lon < -100 && lat > 36) return 'in the Great Plains';
  if (lon < -100) return 'in the arid interior West';
  return 'in the interior eastern United States';
}

// --- Population descriptor ---
function popDesc(pop?: number): string {
  if (!pop || pop < 500)   return 'a small unincorporated community';
  if (pop < 2_500)         return `a small community of about ${pop.toLocaleString()}`;
  if (pop < 10_000)        return `a town of roughly ${pop.toLocaleString()} residents`;
  if (pop < 50_000)        return `a city of approximately ${pop.toLocaleString()} residents`;
  if (pop < 250_000)       return `a city of ${pop.toLocaleString()} residents`;
  return `a major city of over ${pop.toLocaleString()} residents`;
}

// --- Score comparison helpers ---
function vsState(score: number, avg?: number): string {
  if (!avg) return '';
  const d = score - avg;
  if (d > 1.5) return `, considerably above the ${avg.toFixed(1)}/10 state average`;
  if (d > 0.4) return `, slightly above the ${avg.toFixed(1)}/10 state average`;
  if (d < -1.5) return `, considerably below the ${avg.toFixed(1)}/10 state average`;
  if (d < -0.4) return `, slightly below the ${avg.toFixed(1)}/10 state average`;
  return `, near the ${avg.toFixed(1)}/10 state average`;
}

function vsNation(score: number, nat: number): string {
  const d = score - nat;
  if (d > 2.0) return `well above the U.S. national average of ${nat.toFixed(1)}/10`;
  if (d > 0.5) return `above the U.S. national average of ${nat.toFixed(1)}/10`;
  if (d < -2.0) return `well below the U.S. national average of ${nat.toFixed(1)}/10`;
  if (d < -0.5) return `below the U.S. national average of ${nat.toFixed(1)}/10`;
  return `near the U.S. national average of ${nat.toFixed(1)}/10`;
}

function hazardName(h?: string | null): string {
  if (!h) return '';
  return h.replace(/_/g, ' ');
}

// --- Preparedness paragraphs ---
const PREP: Record<string, string[]> = {
  'Very High': [
    `Given {city}'s very high risk classification, residents should treat disaster preparedness as a year-round priority. This means maintaining updated homeowners and flood insurance, building a 72-hour emergency kit, knowing the evacuation routes for the primary hazards, and signing up for local emergency alert systems.`,
    `The very high risk environment in {city} warrants proactive steps beyond standard preparedness. Review property insurance annually to ensure it covers the area's primary hazards, including {h1}. Establish a household emergency plan and keep supplies stocked, as the region's risk profile may require rapid response.`,
  ],
  'High': [
    `With a high natural disaster risk rating, {city} residents benefit from taking preparedness seriously. Reviewing insurance coverage for {h1} and secondary hazards, registering for emergency alerts, and maintaining a household emergency kit are practical steps that can significantly reduce impact during a major event.`,
    `{city}'s high risk designation reflects meaningful exposure to natural hazards. Residents should verify that their insurance covers the area's primary risks, prepare a family emergency plan, and stay informed about seasonal hazard peaks through local weather and emergency management services.`,
  ],
  'Moderate': [
    `{city}'s moderate risk profile means that while catastrophic events are less frequent, they do occur. Standard homeowners insurance typically covers many common hazards here, but confirming that {h1} exposure is adequately protected is a worthwhile step for property owners.`,
    `With a moderate risk rating, {city} residents are well-served by maintaining standard preparedness practices — an emergency supply kit, awareness of local hazard seasonality, and insurance that covers the top local risks. Periodic review of coverage for {h1} is recommended.`,
  ],
  'Low': [
    `{city} carries a below-average natural disaster risk, reflecting fewer and less severe hazard exposures than typical U.S. communities. Even so, the area's primary risk — {h1} — warrants awareness and appropriate insurance coverage, as lower risk does not mean zero risk.`,
    `Despite its lower-than-average risk classification, {city} is not immune to natural hazards. Basic preparedness — an emergency kit, awareness of seasonal risks, and property insurance that covers {h1} — remains prudent for all residents.`,
  ],
  'Very Low': [
    `{city} is among the lowest-risk communities in the country for natural disasters, but maintaining basic preparedness practices is advisable regardless of risk level. Ensure your property insurance adequately covers any residual hazards, and stay informed about local emergency alerts.`,
    `As one of the country's lower-risk communities for natural disasters, {city} offers residents a favorable environment. Standard homeowners insurance and basic emergency awareness are sufficient for most residents, though verifying coverage for {h1} remains a sensible precaution.`,
  ],
};

// --- "What this means" bullets per hazard ---
const HAZARD_BULLETS: Record<string, string[]> = {
  flood: [
    'Check whether your property sits in a FEMA-designated Special Flood Hazard Area — standard homeowners policies do not cover flood damage.',
    'Consider National Flood Insurance Program (NFIP) coverage; there is typically a 30-day waiting period before it takes effect.',
    'Keep critical utilities and valuables elevated above potential flood levels, and know your nearest higher-ground evacuation route.',
  ],
  earthquake: [
    'Standard homeowners insurance excludes earthquake damage — a separate earthquake policy or endorsement is needed.',
    'Secure heavy furniture, water heaters, and shelving to wall studs to reduce injury and damage during shaking.',
    'Identify "drop, cover, and hold on" spots in each room and keep an emergency kit with water for at least 72 hours.',
  ],
  wildfire: [
    'Create defensible space by clearing flammable vegetation within 30–100 feet of structures.',
    'Use fire-resistant roofing and screen vents to block ember intrusion, the leading cause of home ignition.',
    'Prepare a go-bag and evacuation plan; wildfires can move faster than expected when winds pick up.',
  ],
  tornado: [
    'Identify the safest interior room on the lowest floor — away from windows — as your shelter.',
    'Enable Wireless Emergency Alerts on your phone and have a NOAA weather radio as a backup.',
    'Review whether your insurance covers wind and debris damage, and document belongings in advance.',
  ],
  hurricane: [
    'Wind damage is usually covered by homeowners insurance, but storm-surge flooding requires separate flood coverage.',
    'Know your evacuation zone and route before hurricane season begins each June.',
    'Keep at least a week of supplies on hand; power and water service can be disrupted for days after landfall.',
  ],
  wind: [
    'Inspect and reinforce roofing, siding, and garage doors, which are common failure points in high winds.',
    'Secure or store outdoor furniture and loose objects that can become projectiles.',
    'Confirm your policy covers wind damage and keep an inventory of property for claims.',
  ],
  hail: [
    'Impact-resistant (Class 4) roofing can reduce hail damage and may lower insurance premiums.',
    'Park vehicles under cover when severe storms are forecast to avoid costly hail damage.',
    'Document roof and property condition annually to streamline any future hail claims.',
  ],
  drought: [
    'Adopt water-efficient landscaping and fixtures to reduce strain during extended dry periods.',
    'Be aware that prolonged drought raises secondary risks including wildfire and foundation soil movement.',
    'Follow local water-use restrictions, which may be enacted during severe drought conditions.',
  ],
  heat: [
    'Ensure reliable air conditioning and identify nearby cooling centers for extreme heat days.',
    'Check on elderly neighbors and never leave children or pets in parked vehicles.',
    'Stay hydrated and limit outdoor activity during the hottest hours when heat advisories are issued.',
  ],
  winter: [
    'Insulate pipes and keep a backup heat source to prevent freezing during extended cold.',
    'Maintain an emergency kit in your vehicle and home for snow- or ice-related power outages.',
    'Clear roof snow loads when heavy to prevent structural strain and ice dams.',
  ],
  lightning: [
    'Install whole-home surge protection to shield electronics from strike-related power surges.',
    'Follow the "when thunder roars, go indoors" rule and wait 30 minutes after the last thunder.',
    'Avoid plumbing and corded electronics during active thunderstorms.',
  ],
  landslide: [
    'Watch for warning signs such as new cracks, tilting trees, or changes in water drainage on slopes.',
    'Standard insurance generally excludes landslide and earth-movement damage — ask about specialized coverage.',
    'Have an evacuation plan ready during periods of intense or prolonged rainfall.',
  ],
  coastal_flood: [
    'Coastal flood and storm-surge damage requires separate flood insurance, not standard homeowners coverage.',
    'Know your evacuation zone and monitor tidal and surge forecasts during coastal storms.',
    'Elevate utilities and consider flood-resistant construction in low-lying shoreline areas.',
  ],
  cold_wave: [
    'Protect pipes, pets, and plants, and ensure heating systems are serviced before winter.',
    'Keep emergency heat and supplies ready in case of cold-related power outages.',
    'Dress in layers and limit exposure during extreme cold to prevent frostbite and hypothermia.',
  ],
  ice_storm: [
    'Prepare for multi-day power outages, as ice accretion frequently downs power lines.',
    'Keep walkways treated and avoid travel during freezing-rain events.',
    'Have a backup heat source and charged devices ready before winter storms arrive.',
  ],
  tsunami: [
    'If you feel strong shaking near the coast, move to high ground immediately — do not wait for an official warning.',
    'Learn your community evacuation routes and the location of designated assembly areas.',
    'Standard homeowners insurance excludes tsunami flooding; flood coverage may be needed.',
  ],
  volcano: [
    'Keep dust masks and eye protection on hand for ashfall events, which can affect breathing and visibility.',
    'Monitor official volcano alert levels and have an evacuation plan for lava or lahar zones.',
    'Protect electronics and HVAC systems from fine volcanic ash during eruptions.',
  ],
  avalanche: [
    'Check avalanche forecasts before backcountry travel and carry a beacon, probe, and shovel.',
    'Be aware of slope angles and recent snow loading, which drive avalanche risk.',
    'Properties in runout zones may require specialized hazard assessment and insurance.',
  ],
};

// --- Main export ---
export interface CityContent {
  paragraphOverview: string;
  paragraphPrimaryRisk: string;
  paragraphRiskProfile: string;
  paragraphPreparedness: string;
  whatThisMeans: string[];
}

export type LocationKind = 'city' | 'zip' | 'county';

export function generateCityContent(
  location: LocationRow,
  summary: RiskSummaryRow,
  kind: LocationKind = 'city',
  displayNameOverride?: string,
): CityContent {
  // Seed from the most specific identifier so each ZIP/city/county varies
  const seed = hashStr(location.zip_code ?? location.full_slug ?? location.slug);

  const city     = displayNameOverride ?? location.name;
  const state    = location.state_name;
  const county   = location.county_name;
  const pop      = location.population;
  const sc       = location.state_code;
  const climate  = STATE_CLIMATE[sc] ?? { label: 'temperate continental', detail: 'a temperate continental climate with four seasons', season: 'seasonal severe weather' };

  const geo      = getGeoContext(location.latitude, location.longitude, sc);
  const popStr   = popDesc(pop);
  const h1       = summary.top_hazard_1;
  const h2       = summary.top_hazard_2;
  const h3       = summary.top_hazard_3;

  // --- Paragraph 1: Overview (framing differs by location kind) ---
  let overviewVariants: string[];
  if (kind === 'zip') {
    const placeStr = location.city_name
      ? `the ${location.city_name} area`
      : `${county ? county + ' County' : state}`;
    overviewVariants = [
      `${city} covers part of ${placeStr}${county && location.city_name ? ` in ${county} County` : ''}, ${geo}. The surrounding region experiences ${climate.detail}, with ${climate.season} shaping the natural hazards that residents of this ZIP code face. Risk scores here are derived from FEMA data for the encompassing county.`,
      `Located ${geo}, ${city}${location.city_name ? ` serves the ${location.city_name} community` : ''}${county ? ` within ${county} County` : ''}. The ${climate.label} climate of this part of ${state} — bringing ${climate.detail} — directly shapes the hazard exposure for properties in this postal area.`,
      `${city}${location.city_name ? ` in ${location.city_name}` : ''}${county ? `, ${county} County,` : ''} sits ${geo}. Its ${climate.label} climate produces ${climate.detail}, and notably ${climate.season}. These conditions define the natural disaster environment for households across this ZIP code.`,
    ];
  } else if (kind === 'county') {
    overviewVariants = [
      `${city} is located ${geo} in ${state}${pop ? `, home to roughly ${pop.toLocaleString()} residents` : ''}. The county experiences ${climate.detail}, with ${climate.season} shaping the natural hazards faced by its communities. FEMA assesses risk at this county level, providing the baseline for every city and ZIP code within its boundaries.`,
      `Situated ${geo}, ${city} in ${state} experiences a ${climate.label} climate marked by ${climate.detail}. ${climate.season.charAt(0).toUpperCase() + climate.season.slice(1)} is a defining feature of the regional hazard profile that affects residents and property owners countywide.`,
      `${city}, ${geo} in ${state}, is characterized by its ${climate.label} climate — ${climate.detail}. The county faces ${climate.season}, and its FEMA risk assessment establishes the hazard baseline shared by all the towns and cities it contains.`,
    ];
  } else {
    overviewVariants = [
      `${city} is ${popStr}${county ? ` in ${county} County` : ''}, ${geo}. The area experiences ${climate.detail}, with ${climate.season} shaping the pattern of natural hazards that residents encounter. Understanding the local risk profile is essential for anyone living in, moving to, or owning property in ${city}.`,
      `Located ${geo}${county ? ` in ${county} County` : ''}, ${city} is ${popStr}. The ${climate.label} climate that characterizes this part of ${state} — marked by ${climate.detail} — directly influences the types and severity of natural hazards present, making ${city} a community where hazard awareness has real practical value.`,
      `${city}${county ? `, in ${county} County,` : ''} is ${popStr} situated ${geo}. Its ${climate.label} climate brings ${climate.detail}, and in particular ${climate.season}. These conditions collectively define the natural hazard environment that ${city} residents and property owners must navigate.`,
    ];
  }
  const paragraphOverview = pick(overviewVariants, seed, 0);

  // --- Paragraph 2: Primary Risk ---
  const hazardSents = HAZARD_SENTENCES[h1 ?? 'flood'] ?? HAZARD_SENTENCES['flood'];
  const hazardSent  = pick(hazardSents, seed, 1);

  const primaryVariants = [
    `${city}'s overall natural disaster risk is rated ${summary.overall_score.toFixed(1)}/10 (${summary.risk_category}) by FEMA's National Risk Index. ${hazardSent}${h2 ? ` Secondary hazards include ${hazardName(h2)}${h3 ? ` and ${hazardName(h3)}` : ''}.` : ''}`,
    `According to FEMA's National Risk Index, ${city} carries an overall risk score of ${summary.overall_score.toFixed(1)}/10, placing it in the ${summary.risk_category.toLowerCase()} category. ${hazardSent}${h2 ? ` The area also faces notable exposure to ${hazardName(h2)}${h3 ? ` and ${hazardName(h3)}` : ''}.` : ''}`,
    `FEMA rates ${city}'s composite natural disaster risk at ${summary.overall_score.toFixed(1)} out of 10 — ${summary.risk_category.toLowerCase()} risk. ${hazardSent}${h2 ? ` Residents should also account for ${hazardName(h2)}${h3 ? ` and ${hazardName(h3)} risk` : ''}` : ''} in their preparedness planning.`,
  ];
  const paragraphPrimaryRisk = pick(primaryVariants, seed, 2);

  // --- Paragraph 3: Risk profile comparison ---
  const stateStr  = vsState(summary.overall_score, summary.state_avg_score);
  const nationStr = vsNation(summary.overall_score, summary.national_avg_score);

  const profileVariants = [
    `${city}'s risk score${stateStr} and ${nationStr}. Of the 18 hazard categories tracked by FEMA${county ? ` for ${county} County` : ''}, the highest-scoring are ${hazardName(h1)}${h2 ? `, ${hazardName(h2)}` : ''}${h3 ? `, and ${hazardName(h3)}` : ''}. These scores reflect county-level data and represent the baseline risk that all communities in the county share.`,
    `Relative to other U.S. communities, ${city}'s natural disaster risk is ${nationStr}${stateStr}. The hazard distribution here is led by ${hazardName(h1)}${h2 ? ` and ${hazardName(h2)}` : ''}, as measured by FEMA across ${county ? county + ' County' : state}. While city-specific sub-county variation exists, these scores represent the best available federal risk estimate.`,
    `Within ${state}, ${city}'s risk is${stateStr}. Nationally, it ranks ${nationStr}. FEMA's analysis of ${county ? county + ' County' : state} identifies ${hazardName(h1)} as the foremost hazard${h2 ? `, followed by ${hazardName(h2)}` : ''}${h3 ? ` and ${hazardName(h3)}` : ''}. These rankings reflect the relative frequency and severity of each hazard type in the local environment.`,
  ];
  const paragraphRiskProfile = pick(profileVariants, seed, 3);

  // --- Paragraph 4: Preparedness ---
  const catKey = summary.risk_category as keyof typeof PREP;
  const prepOptions = PREP[catKey] ?? PREP['Moderate'];
  const prepRaw = pick(prepOptions, seed, 4);
  const paragraphPreparedness = prepRaw
    .replace(/{city}/g, city)
    .replace(/{h1}/g, hazardName(h1));

  // --- "What this means" bullets — specific to the top hazard ---
  const allBullets = HAZARD_BULLETS[h1 ?? 'flood'] ?? HAZARD_BULLETS['flood'];
  // Rotate the starting bullet by the seed so neighboring areas lead with
  // a different point, then take 3 (wrapping around).
  const startIdx = Math.abs(seed) % allBullets.length;
  const whatThisMeans = [0, 1, 2].map(i => allBullets[(startIdx + i) % allBullets.length]);

  return {
    paragraphOverview,
    paragraphPrimaryRisk,
    paragraphRiskProfile,
    paragraphPreparedness,
    whatThisMeans,
  };
}
