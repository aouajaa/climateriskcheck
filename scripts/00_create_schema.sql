-- Locations: every state, county, city, and ZIP code
CREATE TABLE IF NOT EXISTS locations (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  type         TEXT NOT NULL CHECK(type IN ('state','county','city','zip')),
  name         TEXT NOT NULL,
  slug         TEXT NOT NULL,         -- URL-safe name, e.g. "austin"
  full_slug    TEXT NOT NULL,         -- full path, e.g. "texas/austin"
  zip_code     TEXT,                  -- only for type='zip'
  city_name    TEXT,                  -- parent city name
  county_name  TEXT,                  -- parent county name
  county_fips  TEXT,                  -- 5-digit FIPS code
  state_name   TEXT NOT NULL,
  state_code   TEXT NOT NULL,         -- 2-letter, e.g. "TX"
  latitude     REAL,
  longitude    REAL,
  population   INTEGER DEFAULT 0,
  created_at   TEXT DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_locations_full_slug ON locations(full_slug);
CREATE INDEX IF NOT EXISTS idx_locations_type ON locations(type);
CREATE INDEX IF NOT EXISTS idx_locations_state ON locations(state_code);
CREATE INDEX IF NOT EXISTS idx_locations_zip ON locations(zip_code);
CREATE INDEX IF NOT EXISTS idx_locations_county_fips ON locations(county_fips);

-- Raw risk scores per hazard per location
CREATE TABLE IF NOT EXISTS risk_scores (
  location_id  INTEGER NOT NULL REFERENCES locations(id),
  hazard       TEXT NOT NULL,
  score        REAL NOT NULL,         -- normalized 1.0 to 10.0
  raw_value    REAL,                  -- original FEMA/USGS value
  percentile   REAL,                  -- 0-100 percentile within US
  source       TEXT,                  -- 'FEMA_NRI', 'USGS', 'NOAA'
  PRIMARY KEY (location_id, hazard)
);

-- Pre-computed summary (for fast page rendering)
CREATE TABLE IF NOT EXISTS risk_summary (
  location_id        INTEGER PRIMARY KEY REFERENCES locations(id),
  overall_score      REAL NOT NULL,
  risk_category      TEXT NOT NULL,   -- 'Very High','High','Moderate','Low','Very Low'
  top_hazard_1       TEXT,
  top_hazard_2       TEXT,
  top_hazard_3       TEXT,
  flood_score        REAL DEFAULT 0,
  earthquake_score   REAL DEFAULT 0,
  wildfire_score     REAL DEFAULT 0,
  tornado_score      REAL DEFAULT 0,
  hurricane_score    REAL DEFAULT 0,
  wind_score         REAL DEFAULT 0,
  hail_score         REAL DEFAULT 0,
  drought_score      REAL DEFAULT 0,
  heat_score         REAL DEFAULT 0,
  winter_score       REAL DEFAULT 0,
  lightning_score    REAL DEFAULT 0,
  landslide_score    REAL DEFAULT 0,
  tsunami_score      REAL DEFAULT 0,
  volcano_score      REAL DEFAULT 0,
  avalanche_score    REAL DEFAULT 0,
  coastal_flood_score REAL DEFAULT 0,
  cold_wave_score    REAL DEFAULT 0,
  ice_storm_score    REAL DEFAULT 0,
  state_avg_score    REAL,
  national_avg_score REAL DEFAULT 4.5,
  updated_at         TEXT DEFAULT (datetime('now'))
);

-- Search index (for the search bar autocomplete)
CREATE VIRTUAL TABLE IF NOT EXISTS location_search
USING fts5(name, state_name, zip_code, location_id UNINDEXED);
