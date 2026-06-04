"""
Generate uscities.csv from uszips.csv (already downloaded).
Groups ZIP data by city+state, picks the most populous ZIP per city.
"""
import pandas as pd
import os

INPUT = 'data/uszips.csv'
OUTPUT = 'data/uscities.csv'

if os.path.exists(OUTPUT):
    print(f"Already exists: {OUTPUT}")
    import sys; sys.exit(0)

print("Reading uszips.csv...")
df = pd.read_csv(INPUT, dtype={'zip': str, 'county_fips': str})
df['county_fips'] = df['county_fips'].str.zfill(5)
df['population'] = pd.to_numeric(df['population'], errors='coerce').fillna(0).astype(int)

# Filter out military, imprecise
df = df[df['military'] != True]

# Group by city + state_id, pick the row with highest population
print(f"Total ZIP rows: {len(df)}")
cities = (
    df.sort_values('population', ascending=False)
    .groupby(['city', 'state_id'], as_index=False)
    .first()
)

# Rename/select columns to match uscities format
cities = cities.rename(columns={'state_id': 'state_id', 'state_name': 'state_name'})
cities['county_name'] = cities['county_name']

out = cities[['city', 'state_id', 'state_name', 'county_fips', 'county_name',
              'lat', 'lng', 'population']].copy()

out.to_csv(OUTPUT, index=False)
print(f"Saved {len(out)} cities to {OUTPUT}")
