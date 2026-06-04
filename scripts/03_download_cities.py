"""
Downloads US cities list from simplemaps (free basic tier).
Provides: city, state, county, lat, lng, population, zip codes.
CC BY 4.0 for non-commercial use.
"""
import requests
import os
import zipfile

URL = "https://simplemaps.com/static/data/us-cities/1.80/basic/simplemaps_uscities_basicv1.80.zip"
OUTPUT_ZIP = "data/uscities.zip"
OUTPUT_CSV = "data/uscities.csv"


def download():
    if os.path.exists(OUTPUT_CSV):
        print(f"Already exists: {OUTPUT_CSV}")
        return
    os.makedirs("data", exist_ok=True)
    print("Downloading simplemaps US cities database...")
    r = requests.get(URL, timeout=120,
                     headers={"User-Agent": "Mozilla/5.0"})
    r.raise_for_status()
    with open(OUTPUT_ZIP, 'wb') as f:
        f.write(r.content)
    print("Extracting...")
    with zipfile.ZipFile(OUTPUT_ZIP, 'r') as z:
        z.extractall("data/")
    for fn in os.listdir("data/"):
        if fn.startswith("uscities") and fn.endswith(".csv") and fn != "uscities.csv":
            os.rename(f"data/{fn}", OUTPUT_CSV)
    print(f"Cities data ready: {OUTPUT_CSV}")


if __name__ == "__main__":
    download()
