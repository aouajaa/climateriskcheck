"""
Download FEMA NRI Counties data from ArcGIS - attributes only, no geometry.
"""
import ssl, urllib.request, json, csv, os, time, sys

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

HEADERS = {'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'}
OUTPUT = 'data/NRI_Table_Counties.csv'

layer_url = "https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Counties/FeatureServer/0"


def fetch(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, context=ctx, timeout=60) as r:
        return json.loads(r.read())


if os.path.exists(OUTPUT):
    os.remove(OUTPUT)
    print(f"Removed old file: {OUTPUT}")

os.makedirs('data', exist_ok=True)

print("Getting feature count...")
count_data = fetch(layer_url + '/query?where=1%3D1&returnCountOnly=true&f=json')
total = count_data.get('count', 0)
print(f"Total features: {total}")

# Get field names from layer metadata
print("Getting field names...")
layer_info = fetch(layer_url + '?f=json')
field_names = [f['name'] for f in layer_info.get('fields', [])]
# Add lat/lng (from centroid query)
print(f"Fields: {len(field_names)} ({field_names[:5]}...)")

all_rows = []
page_size = 500
offset = 0

print(f"Downloading {total} county records (no geometry)...")
while offset < total:
    # returnGeometry=false avoids polygon complexity
    query_url = (
        f"{layer_url}/query?where=1%3D1"
        f"&outFields=*"
        f"&returnGeometry=false"
        f"&resultOffset={offset}"
        f"&resultRecordCount={page_size}"
        f"&f=json"
    )
    try:
        data = fetch(query_url)
    except Exception as e:
        print(f"Error at offset {offset}: {e}. Retrying...")
        time.sleep(5)
        data = fetch(query_url)

    features = data.get('features', [])
    if not features:
        break

    for feat in features:
        attrs = feat.get('attributes', {})
        all_rows.append(attrs)

    offset += len(features)
    pct = int(offset / total * 100)
    print(f"  {offset}/{total} ({pct}%)", flush=True)

    if len(features) < page_size:
        break
    time.sleep(0.1)

print(f"Downloaded {len(all_rows)} records. Writing CSV...")
if all_rows:
    # Use field_names from layer metadata for consistent ordering
    # Fill in any missing fields with None
    with open(OUTPUT, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=field_names, extrasaction='ignore')
        writer.writeheader()
        writer.writerows(all_rows)
    size_mb = os.path.getsize(OUTPUT) / 1024 / 1024
    print(f"Saved: {OUTPUT} ({size_mb:.1f} MB, {len(all_rows)} rows)")
else:
    print("ERROR: No data downloaded!")
    sys.exit(1)
