"""
Main database builder.
Reads: NRI_Table_Counties.csv, uszips.csv, uscities.csv
Writes: db/climateriskcheck.db

Run after 01, 02, 03 download scripts complete.
"""
import pandas as pd
import sqlite3
import os
import re
from tqdm import tqdm

DB_PATH = "db/climateriskcheck.db"

HAZARD_MAP = {
    'AVLN_RISKS': 'avalanche',
    'CFLD_RISKS': 'coastal_flood',
    'CWAV_RISKS': 'cold_wave',
    'DRGT_RISKS': 'drought',
    'ERQK_RISKS': 'earthquake',
    'HAIL_RISKS': 'hail',
    'HWAV_RISKS': 'heat',
    'HRCN_RISKS': 'hurricane',
    'ISTM_RISKS': 'ice_storm',
    'LNDS_RISKS': 'landslide',
    'LTNG_RISKS': 'lightning',
    'RFLD_RISKS': 'flood',
    'SWND_RISKS': 'wind',
    'TRND_RISKS': 'tornado',
    'TSUN_RISKS': 'tsunami',
    'VLCN_RISKS': 'volcano',
    'WFIR_RISKS': 'wildfire',
    'WNTW_RISKS': 'winter',
}

STATE_NAMES = {
    'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
    'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
    'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho',
    'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
    'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
    'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
    'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada',
    'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York',
    'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
    'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
    'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah',
    'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
    'WI': 'Wisconsin', 'WY': 'Wyoming', 'DC': 'District of Columbia',
}


def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    return text.strip("-")


def normalize_scores(series: pd.Series, min_out=1.0, max_out=10.0) -> pd.Series:
    """Normalize a series to 1-10 using percentile rank."""
    pct = series.rank(pct=True, na_option='bottom')
    return (pct * (max_out - min_out) + min_out).round(1)


def get_risk_category(score: float) -> str:
    if score >= 8.0:
        return 'Very High'
    if score >= 6.0:
        return 'High'
    if score >= 4.0:
        return 'Moderate'
    if score >= 2.0:
        return 'Low'
    return 'Very Low'


def build():
    os.makedirs("db", exist_ok=True)

    print("Reading FEMA NRI data...")
    nri = pd.read_csv("data/NRI_Table_Counties.csv", dtype={'STCOFIPS': str})
    nri['STCOFIPS'] = nri['STCOFIPS'].str.zfill(5)

    print("Reading ZIP database...")
    zips = pd.read_csv("data/uszips.csv", dtype={'zip': str, 'county_fips': str})
    zips['zip'] = zips['zip'].str.zfill(5)
    zips['county_fips'] = zips['county_fips'].str.zfill(5)

    print("Reading cities database...")
    cities = pd.read_csv("data/uscities.csv", dtype={'county_fips': str})
    cities['county_fips'] = cities['county_fips'].str.zfill(5)

    # Normalize all hazard scores to 1-10
    print("Normalizing hazard scores...")
    for fema_col in HAZARD_MAP.keys():
        if fema_col in nri.columns:
            nri[f'{fema_col}_norm'] = normalize_scores(nri[fema_col].fillna(0))

    # Compute overall score as mean of all hazards
    norm_cols = [f'{c}_norm' for c in HAZARD_MAP.keys() if f'{c}_norm' in nri.columns]
    nri['overall_score'] = nri[norm_cols].mean(axis=1).round(1)

    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)
    conn = sqlite3.connect(DB_PATH)

    # Create schema
    with open("scripts/00_create_schema.sql") as f:
        conn.executescript(f.read())

    print("Inserting states...")
    for state_code, state_name in STATE_NAMES.items():
        conn.execute("""
            INSERT OR IGNORE INTO locations
            (type, name, slug, full_slug, state_name, state_code)
            VALUES (?, ?, ?, ?, ?, ?)
        """, ('state', state_name, slugify(state_name),
              slugify(state_name), state_name, state_code))
    conn.commit()

    print("Inserting counties + county risk scores...")
    for _, row in tqdm(nri.iterrows(), total=len(nri)):
        fips = str(row['STCOFIPS'])
        state_code = str(row.get('STATEABBRV', '')).strip()
        state_name = STATE_NAMES.get(state_code, state_code)
        county_name = str(row.get('COUNTY', 'Unknown County')).strip()

        if not county_name or county_name == 'nan':
            continue

        county_slug = slugify(county_name)
        full_slug = f"{slugify(state_name)}/{county_slug}-county"

        cur = conn.execute("""
            INSERT OR IGNORE INTO locations
            (type, name, slug, full_slug, county_name, county_fips,
             state_name, state_code, latitude, longitude, population)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, ('county', county_name, county_slug, full_slug,
              county_name, fips, state_name, state_code,
              row.get('LATITUDE'), row.get('LONGITUDE'),
              int(row.get('POPULATION', 0) or 0)))
        location_id = cur.lastrowid

        if not location_id:
            row2 = conn.execute(
                "SELECT id FROM locations WHERE full_slug=?", (full_slug,)
            ).fetchone()
            if row2:
                location_id = row2[0]
            else:
                continue

        # Insert hazard scores
        hazard_scores: dict[str, float] = {}
        for fema_col, hazard_name in HAZARD_MAP.items():
            norm_col = f'{fema_col}_norm'
            score = float(row.get(norm_col, 1.0) or 1.0)
            hazard_scores[hazard_name] = score
            conn.execute("""
                INSERT OR REPLACE INTO risk_scores
                (location_id, hazard, score, raw_value, source)
                VALUES (?, ?, ?, ?, ?)
            """, (location_id, hazard_name, score,
                  float(row.get(fema_col, 0) or 0), 'FEMA_NRI'))

        sorted_hazards = sorted(hazard_scores.items(), key=lambda x: x[1], reverse=True)
        top3 = [h[0] for h in sorted_hazards[:3]]
        overall = float(row.get('overall_score', 5.0) or 5.0)

        conn.execute("""
            INSERT OR REPLACE INTO risk_summary
            (location_id, overall_score, risk_category,
             top_hazard_1, top_hazard_2, top_hazard_3,
             flood_score, earthquake_score, wildfire_score, tornado_score,
             hurricane_score, wind_score, hail_score, drought_score,
             heat_score, winter_score, lightning_score, landslide_score,
             tsunami_score, volcano_score, avalanche_score,
             coastal_flood_score, cold_wave_score, ice_storm_score)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (location_id, overall, get_risk_category(overall),
              top3[0] if len(top3) > 0 else None,
              top3[1] if len(top3) > 1 else None,
              top3[2] if len(top3) > 2 else None,
              hazard_scores.get('flood', 0),
              hazard_scores.get('earthquake', 0),
              hazard_scores.get('wildfire', 0),
              hazard_scores.get('tornado', 0),
              hazard_scores.get('hurricane', 0),
              hazard_scores.get('wind', 0),
              hazard_scores.get('hail', 0),
              hazard_scores.get('drought', 0),
              hazard_scores.get('heat', 0),
              hazard_scores.get('winter', 0),
              hazard_scores.get('lightning', 0),
              hazard_scores.get('landslide', 0),
              hazard_scores.get('tsunami', 0),
              hazard_scores.get('volcano', 0),
              hazard_scores.get('avalanche', 0),
              hazard_scores.get('coastal_flood', 0),
              hazard_scores.get('cold_wave', 0),
              hazard_scores.get('ice_storm', 0)))
    conn.commit()

    print("Inserting cities...")
    for _, row in tqdm(cities.iterrows(), total=len(cities)):
        city_name = str(row.get('city', '')).strip()
        state_code = str(row.get('state_id', '')).strip()
        state_name = STATE_NAMES.get(state_code, state_code)
        county_fips = str(row.get('county_fips', '')).zfill(5)
        county_name = str(row.get('county_name', '')).strip()
        if not city_name or city_name == 'nan':
            continue
        city_slug = slugify(city_name)
        full_slug = f"{slugify(state_name)}/{city_slug}"
        conn.execute("""
            INSERT OR IGNORE INTO locations
            (type, name, slug, full_slug, city_name, county_name, county_fips,
             state_name, state_code, latitude, longitude, population)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, ('city', city_name, city_slug, full_slug,
              city_name, county_name, county_fips, state_name, state_code,
              row.get('lat'), row.get('lng'),
              int(0 if pd.isna(row.get('population', 0)) else (row.get('population', 0) or 0))))
    conn.commit()

    print("Inserting ZIP codes and inheriting county scores...")
    for _, row in tqdm(zips.iterrows(), total=len(zips)):
        zip_code = str(row.get('zip', '')).zfill(5)
        county_fips = str(row.get('county_fips', '')).zfill(5)
        city_name = str(row.get('city', '')).strip()
        state_code = str(row.get('state_id', '')).strip()
        state_name = STATE_NAMES.get(state_code, state_code)

        if not zip_code or zip_code == '00000':
            continue

        full_slug = f"zip/{zip_code}"
        cur = conn.execute("""
            INSERT OR IGNORE INTO locations
            (type, name, slug, full_slug, zip_code, city_name,
             county_fips, state_name, state_code, latitude, longitude, population)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, ('zip', f"ZIP {zip_code}", zip_code, full_slug,
              zip_code, city_name, county_fips, state_name, state_code,
              row.get('lat'), row.get('lng'),
              int(0 if pd.isna(row.get('population', 0)) else (row.get('population', 0) or 0))))
        location_id = cur.lastrowid

        if not location_id:
            row2 = conn.execute(
                "SELECT id FROM locations WHERE zip_code=? AND type='zip'", (zip_code,)
            ).fetchone()
            if row2:
                location_id = row2[0]
            else:
                continue

        # Inherit county risk scores
        county_summary = conn.execute("""
            SELECT rs.location_id, rs.overall_score, rs.risk_category,
                   rs.top_hazard_1, rs.top_hazard_2, rs.top_hazard_3,
                   rs.flood_score, rs.earthquake_score, rs.wildfire_score,
                   rs.tornado_score, rs.hurricane_score, rs.wind_score,
                   rs.hail_score, rs.drought_score, rs.heat_score,
                   rs.winter_score, rs.lightning_score, rs.landslide_score,
                   rs.tsunami_score, rs.volcano_score, rs.avalanche_score,
                   rs.coastal_flood_score, rs.cold_wave_score, rs.ice_storm_score,
                   rs.state_avg_score, rs.national_avg_score
            FROM risk_summary rs
            JOIN locations l ON l.id = rs.location_id
            WHERE l.county_fips = ? AND l.type = 'county'
            LIMIT 1
        """, (county_fips,)).fetchone()

        if county_summary:
            conn.execute("""
                INSERT OR REPLACE INTO risk_summary
                (location_id, overall_score, risk_category,
                 top_hazard_1, top_hazard_2, top_hazard_3,
                 flood_score, earthquake_score, wildfire_score, tornado_score,
                 hurricane_score, wind_score, hail_score, drought_score,
                 heat_score, winter_score, lightning_score, landslide_score,
                 tsunami_score, volcano_score, avalanche_score,
                 coastal_flood_score, cold_wave_score, ice_storm_score,
                 state_avg_score, national_avg_score)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (location_id,) + county_summary[1:])
    conn.commit()

    # Propagate county scores to cities (inherit by county_fips, fallback to state avg)
    print("Propagating county scores to cities...")
    conn.execute("""
        INSERT OR IGNORE INTO risk_summary
        (location_id, overall_score, risk_category,
         top_hazard_1, top_hazard_2, top_hazard_3,
         flood_score, earthquake_score, wildfire_score, tornado_score,
         hurricane_score, wind_score, hail_score, drought_score,
         heat_score, winter_score, lightning_score, landslide_score,
         tsunami_score, volcano_score, avalanche_score,
         coastal_flood_score, cold_wave_score, ice_storm_score,
         state_avg_score, national_avg_score)
        SELECT
            l.id,
            rs.overall_score, rs.risk_category,
            rs.top_hazard_1, rs.top_hazard_2, rs.top_hazard_3,
            rs.flood_score, rs.earthquake_score, rs.wildfire_score, rs.tornado_score,
            rs.hurricane_score, rs.wind_score, rs.hail_score, rs.drought_score,
            rs.heat_score, rs.winter_score, rs.lightning_score, rs.landslide_score,
            rs.tsunami_score, rs.volcano_score, rs.avalanche_score,
            rs.coastal_flood_score, rs.cold_wave_score, rs.ice_storm_score,
            rs.state_avg_score, rs.national_avg_score
        FROM locations l
        JOIN locations county_l ON county_l.county_fips = l.county_fips AND county_l.type = 'county'
        JOIN risk_summary rs ON rs.location_id = county_l.id
        WHERE l.type = 'city'
    """)
    conn.commit()

    # Compute state averages from county scores
    print("Computing state averages...")
    states = conn.execute(
        "SELECT id, state_code FROM locations WHERE type='state'"
    ).fetchall()
    for state_id, state_code in states:
        avg = conn.execute("""
            SELECT AVG(rs.overall_score)
            FROM risk_summary rs
            JOIN locations l ON l.id = rs.location_id
            WHERE l.state_code = ? AND l.type = 'county'
        """, (state_code,)).fetchone()[0]
        if avg:
            conn.execute("""
                INSERT OR REPLACE INTO risk_summary
                (location_id, overall_score, risk_category, national_avg_score)
                VALUES (?, ?, ?, 4.5)
            """, (state_id, round(avg, 1), get_risk_category(avg)))

    # Fallback: assign state avg to cities/zips with no county match (e.g. independent cities)
    for loc_type in ('city', 'zip'):
        conn.execute(f"""
            INSERT OR IGNORE INTO risk_summary
            (location_id, overall_score, risk_category,
             top_hazard_1, top_hazard_2, top_hazard_3,
             flood_score, earthquake_score, wildfire_score, tornado_score,
             hurricane_score, wind_score, hail_score, drought_score,
             heat_score, winter_score, lightning_score, landslide_score,
             tsunami_score, volcano_score, avalanche_score,
             coastal_flood_score, cold_wave_score, ice_storm_score,
             state_avg_score, national_avg_score)
            SELECT
                l.id,
                rs.overall_score, rs.risk_category,
                rs.top_hazard_1, rs.top_hazard_2, rs.top_hazard_3,
                rs.flood_score, rs.earthquake_score, rs.wildfire_score, rs.tornado_score,
                rs.hurricane_score, rs.wind_score, rs.hail_score, rs.drought_score,
                rs.heat_score, rs.winter_score, rs.lightning_score, rs.landslide_score,
                rs.tsunami_score, rs.volcano_score, rs.avalanche_score,
                rs.coastal_flood_score, rs.cold_wave_score, rs.ice_storm_score,
                rs.overall_score, rs.national_avg_score
            FROM locations l
            JOIN locations state_l ON state_l.state_code = l.state_code AND state_l.type = 'state'
            JOIN risk_summary rs ON rs.location_id = state_l.id
            LEFT JOIN risk_summary existing ON existing.location_id = l.id
            WHERE l.type = '{loc_type}' AND existing.location_id IS NULL
        """)
    conn.commit()

    # Propagate state avg to all locations in state
    conn.execute("""
        UPDATE risk_summary SET state_avg_score = (
            SELECT rs2.overall_score FROM risk_summary rs2
            JOIN locations l2 ON l2.id = rs2.location_id
            WHERE l2.type = 'state'
            AND l2.state_code = (
                SELECT l3.state_code FROM locations l3
                WHERE l3.id = risk_summary.location_id
            )
        )
    """)

    # Build FTS search index
    print("Building FTS search index...")
    rows = conn.execute(
        "SELECT id, name, state_name, zip_code FROM locations WHERE type IN ('city','zip')"
    ).fetchall()
    for loc_id, name, state_name, zip_code in rows:
        conn.execute(
            "INSERT INTO location_search(name, state_name, zip_code, location_id) VALUES (?,?,?,?)",
            (name, state_name, zip_code or '', loc_id)
        )

    conn.commit()
    conn.close()
    print(f"\nDatabase built: {DB_PATH}")
    print("Run: python scripts/05_verify_database.py")


if __name__ == "__main__":
    build()
