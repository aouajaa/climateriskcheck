"""
Download FEMA NRI Counties data from ArcGIS feature service.
Official FEMA dataset: owner=FEMA_NationalRiskIndex
Paginated download (1000 records per page) -> saves as NRI_Table_Counties.csv
"""
import ssl, urllib.request, json, csv, io, os, time
from tqdm import tqdm

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
if hasattr(ssl, 'OP_IGNORE_UNEXPECTED_EOF'):
    ctx.options |= ssl.OP_IGNORE_UNEXPECTED_EOF

HEADERS = {'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'}
OUTPUT = 'data/NRI_Table_Counties.csv'

# Get full item details to find the feature service URL
item_id = '39485e8035d446a5bff03259508ae355'
item_url = f'https://www.arcgis.com/sharing/rest/content/items/{item_id}?f=json'

def fetch(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, context=ctx, timeout=30) as r:
        return json.loads(r.read())

print("Getting item metadata...")
item = fetch(item_url)
service_url = item.get('url', '')
print(f"Service URL: {service_url}")

if not service_url:
    # Try item layers
    item_data = fetch(f'https://www.arcgis.com/sharing/rest/content/items/{item_id}/data?f=json')
    print("Item data:", json.dumps(item_data, indent=2)[:500])
    raise SystemExit("No service URL found")

# Get feature service info
svc_info = fetch(service_url + '?f=json')
layers = svc_info.get('layers', svc_info.get('tables', []))
print(f"Layers: {[l.get('name') for l in layers]}")

# Use layer 0
layer_url = service_url + '/0'
layer_info = fetch(layer_url + '?f=json')
print(f"Layer name: {layer_info.get('name')}")
print(f"Feature count...")

count_data = fetch(layer_url + '/query?where=1%3D1&returnCountOnly=true&f=json')
total = count_data.get('count', 0)
print(f"Total features: {total}")

# Get field names first
fields_data = fetch(layer_url + '?f=json')
field_names = [f['name'] for f in fields_data.get('fields', [])]
print(f"Fields ({len(field_names)}): {field_names[:10]}...")

os.makedirs('data', exist_ok=True)
all_rows = []
page_size = 1000
offset = 0

print(f"\nDownloading {total} county records...")
with tqdm(total=total) as bar:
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
            print(f"\nError at offset {offset}: {e}. Retrying in 3s...")
            time.sleep(3)
            data = fetch(query_url)

        features = data.get('features', [])
        if not features:
            break

        for feat in features:
            attrs = feat.get('attributes', {})
            # Also add geometry if available
            geom = feat.get('geometry', {})
            if geom:
                attrs['LONGITUDE'] = geom.get('x')
                attrs['LATITUDE'] = geom.get('y')
            all_rows.append(attrs)

        bar.update(len(features))
        offset += len(features)
        if len(features) < page_size:
            break
        time.sleep(0.1)

print(f"\nDownloaded {len(all_rows)} records. Writing CSV...")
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
