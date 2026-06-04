"""
Downloads simplemaps free US ZIP database.
No authentication required. CC BY 4.0 for non-commercial use.
For commercial use purchase at: https://simplemaps.com/data/us-zips
"""
import requests
import os
import zipfile

SIMPLEMAPS_URL = "https://simplemaps.com/static/data/us-zips/1.90/basic/simplemaps_uszips_basicv1.90.zip"
OUTPUT_ZIP = "data/uszips.zip"
OUTPUT_CSV = "data/uszips.csv"


def download_simplemaps():
    if os.path.exists(OUTPUT_CSV):
        print(f"Already exists: {OUTPUT_CSV}")
        return
    os.makedirs("data", exist_ok=True)
    print("Downloading simplemaps ZIP database...")
    r = requests.get(SIMPLEMAPS_URL, timeout=120,
                     headers={"User-Agent": "Mozilla/5.0"})
    r.raise_for_status()
    with open(OUTPUT_ZIP, 'wb') as f:
        f.write(r.content)
    print("Extracting...")
    with zipfile.ZipFile(OUTPUT_ZIP, 'r') as z:
        z.extractall("data/")
    # Rename if needed
    for fn in os.listdir("data/"):
        if fn.startswith("uszips") and fn.endswith(".csv") and fn != "uszips.csv":
            os.rename(f"data/{fn}", OUTPUT_CSV)
    print(f"ZIP data ready: {OUTPUT_CSV}")


if __name__ == "__main__":
    download_simplemaps()
