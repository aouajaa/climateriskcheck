"""
Download FEMA NRI Counties data from ArcGIS feature service.
Simplified version without tqdm for Windows compatibility.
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
    print(f"Already exists: {OUTPUT}")
    sys.exit(0)

os.makedirs('data', exist_ok=True)

print("Getting feature count...")
count_data = fetch(layer_url + '/query?where=1%3D1&returnCountOnly=true&f=json')
total = count_data.get('count', 0)
print(f"Total features: {total}")

all_rows = []
page_size = 500
offset = 0

print(f"Downloading {total} county records in pages of {page_size}...")
while offset < total:
    query_url = (
        f"{layer_url}/query?where=1%3D1"
        f"&outFields=*"
        f"&resultOffset={offset}"
        f"&resultRecordCount={page_size}"
        f"&f=json"
    )
    try:
        data = fetch(query_url)
    except Exception as e:
        print(f"Error at offset {offset}: {e}. Retrying in 5s...")
        time.sleep(5)
        try:
            data = fetch(query_url)
        except Exception as e2:
            print(f"Failed again: {e2}. Skipping page.")
            offset += page_size
            continue

    features = data.get('features', [])
    if not features:
        print(f"No features at offset {offset}, stopping.")
        break

    for feat in features:
        attrs = feat.get('attributes', {})
        geom = feat.get('geometry', {})
        if geom:
            attrs['LONGITUDE'] = geom.get('x')
            attrs['LATITUDE'] = geom.get('y')
        all_rows.append(attrs)

    offset += len(features)
    pct = int(offset / total * 100)
    print(f"  {offset}/{total} ({pct}%)", flush=True)

    if len(features) < page_size:
        break
    time.sleep(0.2)

print(f"Downloaded {len(all_rows)} records. Writing CSV...")
if all_rows:
    all_keys = list(all_rows[0].keys())
    with open(OUTPUT, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=all_keys)
        writer.writeheader()
        writer.writerows(all_rows)
    size_mb = os.path.getsize(OUTPUT) / 1024 / 1024
    print(f"Saved: {OUTPUT} ({size_mb:.1f} MB, {len(all_rows)} rows)")
else:
    print("ERROR: No data downloaded!")
    sys.exit(1)
