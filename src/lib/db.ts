// Minimal D1 type — avoids needing @cloudflare/workers-types
type D1Stmt = { bind(...p: unknown[]): { first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }> } };
type D1DB   = { prepare(sql: string): D1Stmt };

let _d1: D1DB | undefined;
let _local: any | undefined;

/** Called by middleware on every Cloudflare request */
export function setD1(db: D1DB) { _d1 = db; }

async function local() {
  if (_local) return _local;
  // Dynamic import → Vite won't try to bundle it for Cloudflare
  const [{ default: Database }, { default: path }] = await Promise.all([
    import('better-sqlite3' as any),
    import('path' as any),
  ]);
  const dbPath = path.join(process.cwd(), 'db', 'climateriskcheck.db');
  _local = new Database(dbPath, { readonly: true });
  _local.pragma('cache_size = -64000');
  return _local;
}

async function one<T>(sql: string, p: unknown[] = []): Promise<T | null> {
  if (_d1) return _d1.prepare(sql).bind(...p).first<T>();
  return (await local()).prepare(sql).get(...p) as T | null;
}

async function all<T>(sql: string, p: unknown[] = []): Promise<T[]> {
  if (_d1) return (await _d1.prepare(sql).bind(...p).all<T>()).results;
  return (await local()).prepare(sql).all(...p) as T[];
}

export interface LocationRow {
  id: number;
  type: 'state' | 'county' | 'city' | 'zip';
  name: string;
  slug: string;
  full_slug: string;
  zip_code?: string;
  city_name?: string;
  county_name?: string;
  county_fips?: string;
  state_name: string;
  state_code: string;
  latitude?: number;
  longitude?: number;
  population?: number;
}

export interface RiskSummaryRow {
  location_id: number;
  overall_score: number;
  risk_category: string;
  top_hazard_1?: string;
  top_hazard_2?: string;
  top_hazard_3?: string;
  flood_score: number; earthquake_score: number; wildfire_score: number;
  tornado_score: number; hurricane_score: number; wind_score: number;
  hail_score: number; drought_score: number; heat_score: number;
  winter_score: number; lightning_score: number; landslide_score: number;
  tsunami_score: number; volcano_score: number; avalanche_score: number;
  coastal_flood_score: number; cold_wave_score: number; ice_storm_score: number;
  state_avg_score?: number;
  national_avg_score: number;
}

export async function getLocationBySlug(s: string) {
  return one<LocationRow>('SELECT * FROM locations WHERE full_slug = ?', [s]);
}
export async function getLocationByZip(zip: string) {
  return one<LocationRow>("SELECT * FROM locations WHERE zip_code = ? AND type = 'zip'", [zip]);
}
export async function getRiskSummary(id: number) {
  return one<RiskSummaryRow>('SELECT * FROM risk_summary WHERE location_id = ?', [id]);
}
export async function getAllStates() {
  return all<LocationRow>("SELECT * FROM locations WHERE type = 'state' ORDER BY name");
}
export async function getAllStatesWithScores() {
  return all<LocationRow & { overall_score?: number }>(`
    SELECT l.*, rs.overall_score FROM locations l
    LEFT JOIN risk_summary rs ON rs.location_id = l.id
    WHERE l.type = 'state' ORDER BY l.name`);
}
export async function getAllCountySlugs() {
  return all<{ full_slug: string }>("SELECT full_slug FROM locations WHERE type = 'county'");
}
export async function getAllCitySlugs() {
  return all<{ full_slug: string }>("SELECT full_slug FROM locations WHERE type = 'city'");
}
export async function getAllZipCodes() {
  return all<{ zip_code: string }>("SELECT zip_code FROM locations WHERE type = 'zip' AND zip_code IS NOT NULL");
}
export async function getChildLocations(
  parentType: 'state' | 'county' | 'city',
  stateCode: string, countyFips?: string, limit = 20
) {
  const childType = ({ state: 'county', county: 'city', city: 'zip' } as const)[parentType];
  if (countyFips) {
    return all<LocationRow & { overall_score?: number }>(`
      SELECT l.*, rs.overall_score FROM locations l
      LEFT JOIN risk_summary rs ON rs.location_id = l.id
      WHERE l.type = ? AND l.county_fips = ? ORDER BY l.population DESC LIMIT ?`,
      [childType, countyFips, limit]);
  }
  return all<LocationRow & { overall_score?: number }>(`
    SELECT l.*, rs.overall_score FROM locations l
    LEFT JOIN risk_summary rs ON rs.location_id = l.id
    WHERE l.type = ? AND l.state_code = ? ORDER BY l.population DESC LIMIT ?`,
    [childType, stateCode, limit]);
}
export async function getRelatedCities(stateCode: string, excludeSlug: string, limit = 8) {
  return all<LocationRow & { overall_score?: number }>(`
    SELECT l.*, rs.overall_score FROM locations l
    LEFT JOIN risk_summary rs ON rs.location_id = l.id
    WHERE l.type = 'city' AND l.state_code = ? AND l.slug != ?
    ORDER BY l.population DESC LIMIT ?`, [stateCode, excludeSlug, limit]);
}
export async function getZipsInCity(cityName: string, stateCode: string, limit = 12) {
  return all<LocationRow & { overall_score?: number }>(`
    SELECT l.*, rs.overall_score FROM locations l
    LEFT JOIN risk_summary rs ON rs.location_id = l.id
    WHERE l.type = 'zip' AND l.city_name = ? AND l.state_code = ?
    ORDER BY l.population DESC LIMIT ?`, [cityName, stateCode, limit]);
}

/**
 * Geographically nearest ZIP codes — primarily within the same county
 * (county_fips is indexed → fast), ordered by squared Euclidean distance from
 * the given location. Falls back to same-state nearest if the county is sparse.
 */
export async function getNearbyZips(loc: LocationRow, limit = 16) {
  const lat = loc.latitude ?? 0;
  const lon = loc.longitude ?? 0;
  const results: (LocationRow & { overall_score?: number })[] = [];
  const seen = new Set<number>([loc.id]);

  if (loc.county_fips && lat && lon) {
    const inCounty = await all<LocationRow & { overall_score?: number }>(`
      SELECT l.*, rs.overall_score,
        ((l.latitude - ?) * (l.latitude - ?) + (l.longitude - ?) * (l.longitude - ?)) AS dist
      FROM locations l
      LEFT JOIN risk_summary rs ON rs.location_id = l.id
      WHERE l.type = 'zip' AND l.county_fips = ? AND l.id != ?
        AND l.latitude IS NOT NULL AND l.longitude IS NOT NULL
      ORDER BY dist ASC LIMIT ?`,
      [lat, lat, lon, lon, loc.county_fips, loc.id, limit]);
    for (const r of inCounty) { if (!seen.has(r.id)) { seen.add(r.id); results.push(r); } }
  }

  // Top up with same-state nearest ZIPs if the county didn't yield enough
  if (results.length < limit && lat && lon) {
    const inState = await all<LocationRow & { overall_score?: number }>(`
      SELECT l.*, rs.overall_score,
        ((l.latitude - ?) * (l.latitude - ?) + (l.longitude - ?) * (l.longitude - ?)) AS dist
      FROM locations l
      LEFT JOIN risk_summary rs ON rs.location_id = l.id
      WHERE l.type = 'zip' AND l.state_code = ? AND l.id != ?
        AND l.latitude IS NOT NULL AND l.longitude IS NOT NULL
      ORDER BY dist ASC LIMIT ?`,
      [lat, lat, lon, lon, loc.state_code, loc.id, limit * 2]);
    for (const r of inState) {
      if (results.length >= limit) break;
      if (!seen.has(r.id)) { seen.add(r.id); results.push(r); }
    }
  }

  return results.slice(0, limit);
}

/** ZIP codes within a county (for county-page internal linking). */
export async function getZipsInCounty(countyFips: string, limit = 30) {
  return all<LocationRow & { overall_score?: number }>(`
    SELECT l.*, rs.overall_score FROM locations l
    LEFT JOIN risk_summary rs ON rs.location_id = l.id
    WHERE l.type = 'zip' AND l.county_fips = ?
    ORDER BY l.population DESC LIMIT ?`, [countyFips, limit]);
}

/** Largest cities in a state by population (for state-hub internal linking). */
export async function getTopCitiesInState(stateCode: string, limit = 12) {
  return all<LocationRow & { overall_score?: number }>(`
    SELECT l.*, rs.overall_score FROM locations l
    LEFT JOIN risk_summary rs ON rs.location_id = l.id
    WHERE l.type = 'city' AND l.state_code = ?
    ORDER BY l.population DESC LIMIT ?`, [stateCode, limit]);
}

// Columns that ranking hub pages (Étape 5) are allowed to sort on. Whitelisted
// so the metric can never be attacker-controlled SQL.
const RANKABLE_COLUMNS = new Set([
  'overall_score', 'flood_score', 'wildfire_score', 'tornado_score',
  'hurricane_score', 'earthquake_score', 'heat_score', 'drought_score',
  'hail_score', 'coastal_flood_score', 'winter_score',
]);

/**
 * Ranked locations for /guides hub pages. Links only to existing deep pages.
 * `column` must be one of RANKABLE_COLUMNS; `order` ASC (safest) or DESC (highest).
 */
export async function getRankedLocations(opts: {
  entityType: 'city' | 'county';
  column: string;
  order: 'ASC' | 'DESC';
  limit?: number;
  minPopulation?: number;
}) {
  const { entityType, column, order, limit = 50, minPopulation = 0 } = opts;
  if (!RANKABLE_COLUMNS.has(column)) throw new Error(`Illegal ranking column: ${column}`);
  const dir = order === 'ASC' ? 'ASC' : 'DESC';
  return all<LocationRow & { overall_score?: number; metric?: number }>(`
    SELECT l.*, rs.overall_score, rs.${column} AS metric
    FROM locations l JOIN risk_summary rs ON rs.location_id = l.id
    WHERE l.type = ? AND l.population >= ? AND rs.${column} IS NOT NULL
    ORDER BY rs.${column} ${dir}, l.population DESC
    LIMIT ?`, [entityType, minPopulation, limit]);
}
export async function getCountiesInState(stateCode: string) {
  return all<LocationRow & { overall_score?: number }>(`
    SELECT l.*, rs.overall_score FROM locations l
    LEFT JOIN risk_summary rs ON rs.location_id = l.id
    WHERE l.type = 'county' AND l.state_code = ? ORDER BY l.population DESC`, [stateCode]);
}
export async function searchLocations(query: string, limit = 10) {
  if (/^\d+$/.test(query)) {
    return all<LocationRow>(`
      SELECT l.* FROM locations l
      WHERE l.zip_code LIKE ? AND l.type = 'zip'
      ORDER BY l.population DESC LIMIT ?`, [`${query}%`, limit]);
  }
  return all<LocationRow>(`
    SELECT l.* FROM locations l
    WHERE l.name LIKE ? AND l.type IN ('city', 'county')
    ORDER BY l.population DESC LIMIT ?`, [`%${query}%`, limit]);
}
