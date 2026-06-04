# HazardCheck — Setup Instructions

## Prerequisites

- **Node.js LTS** — download from https://nodejs.org/en/download (choose "LTS")
- **Python 3.11+** — download from https://python.org/downloads
- **pip packages**: run `pip install requests pandas tqdm`

## Step 1 — Install Node.js dependencies

After installing Node.js, open a terminal in this folder and run:

```bash
npm install
```

## Step 2 — Download FEMA and location data

Run the Python scripts in order:

```bash
python scripts/01_download_fema.py
python scripts/02_download_crosswalk.py
python scripts/03_download_cities.py
```

> If 01_download_fema.py fails (FEMA API can be unreliable), manually download the
> Counties CSV from https://hazards.fema.gov/nri/data-resources and save it as
> `data/NRI_Table_Counties.csv`

## Step 3 — Build the SQLite database

```bash
python scripts/04_build_database.py
```

This takes 5–15 minutes. It will create `db/hazardcheck.db`.

## Step 4 — Verify the database

```bash
python scripts/05_verify_database.py
```

You should see counts like:
- state: 51
- county: ~3,200
- city: ~28,000
- zip: ~33,000

## Step 5 — Build the Astro site

```bash
npm run build
```

## Step 6 — Preview locally

```bash
npx wrangler pages dev dist
```

Then open http://localhost:8788

## Step 7 — Before deploying

1. Replace `ca-pub-XXXXXXXXXXXXXXXXX` with your real Google AdSense publisher ID in:
   - `src/layouts/BaseLayout.astro`
   - `src/components/AdSlot.astro`

2. Replace `TOP_AD_SLOT_ID` and `MID_AD_SLOT_ID` in page files with your real ad slot IDs.

3. Update `wrangler.toml` with your Cloudflare D1 database ID after running:
   ```bash
   npx wrangler d1 create hazardcheck
   npx wrangler d1 execute hazardcheck --local --file=scripts/00_create_schema.sql
   ```

## Deploy to Cloudflare Pages

```bash
npx wrangler pages deploy dist --project-name=hazardcheck
```
