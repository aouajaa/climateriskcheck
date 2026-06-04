"""Find FEMA NRI ArcGIS feature service and download URL"""
import ssl, urllib.request, json

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
if hasattr(ssl, 'OP_IGNORE_UNEXPECTED_EOF'):
    ctx.options |= ssl.OP_IGNORE_UNEXPECTED_EOF
headers = {'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'}

# Search ArcGIS Online for FEMA NRI Counties public datasets
search_url = 'https://www.arcgis.com/sharing/rest/search?q=NRI+Counties+FEMA&num=10&f=json'
req = urllib.request.Request(search_url, headers=headers)
with urllib.request.urlopen(req, context=ctx, timeout=20) as r:
    data = json.loads(r.read())
    print(f"Total results: {data.get('total')}")
    for item in data.get('results', [])[:10]:
        print(f"\n  ID: {item.get('id')}")
        print(f"  Title: {item.get('title','')[:60]}")
        print(f"  Owner: {item.get('owner','')}")
        print(f"  Type: {item.get('type','')}")
        print(f"  Access: {item.get('access','')}")
        if item.get('url'):
            print(f"  URL: {item['url'][:80]}")
