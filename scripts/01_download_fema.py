"""
Downloads the FEMA National Risk Index CSV (county level).
Source: https://hazards.fema.gov/nri/data-resources
File: NRI_Table_Counties.csv (~50MB)

NOTE: If the streaming URL fails, download manually from:
  https://hazards.fema.gov/nri/data-resources
  -> "Download Data" -> "Counties" -> CSV
Then place the file at data/NRI_Table_Counties.csv
"""
import requests
import os
from tqdm import tqdm

# Primary URL (zip archive containing the CSV)
URL_ZIP = "https://hazards.fema.gov/nri/Content/StaticDocuments/DataDownload//NRI_Table_Counties/NRI_Table_Counties.zip"
# Fallback direct CSV
URL_CSV = "https://hazards.fema.gov/api/nri/download/csv/counties"
OUTPUT = "data/NRI_Table_Counties.csv"
OUTPUT_ZIP = "data/NRI_Table_Counties.zip"


def download():
    if os.path.exists(OUTPUT):
        print(f"Already exists: {OUTPUT}")
        return
    os.makedirs("data", exist_ok=True)
    import urllib3, zipfile
    urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
    print("Downloading FEMA NRI county data (zip archive)...")
    try:
        r = requests.get(URL_ZIP, stream=True, timeout=180,
                         headers=headers, verify=False)
        r.raise_for_status()
        total = int(r.headers.get('content-length', 0))
        with open(OUTPUT_ZIP, 'wb') as f, tqdm(total=total, unit='B', unit_scale=True) as bar:
            for chunk in r.iter_content(chunk_size=65536):
                f.write(chunk)
                bar.update(len(chunk))
        print("Extracting CSV from zip...")
        with zipfile.ZipFile(OUTPUT_ZIP, 'r') as z:
            for name in z.namelist():
                if name.endswith('.csv'):
                    with z.open(name) as src, open(OUTPUT, 'wb') as dst:
                        dst.write(src.read())
                    print(f"Extracted: {name} -> {OUTPUT}")
                    break
        return
    except Exception as e:
        print(f"Zip download failed: {e}")
    print("Trying direct CSV download...")
    try:
        r = requests.get(URL_CSV, stream=True, timeout=180,
                         headers=headers, verify=False)
        r.raise_for_status()
        total = int(r.headers.get('content-length', 0))
        with open(OUTPUT, 'wb') as f, tqdm(total=total, unit='B', unit_scale=True) as bar:
            for chunk in r.iter_content(chunk_size=8192):
                f.write(chunk)
                bar.update(len(chunk))
        print(f"Saved: {OUTPUT}")
    except Exception as e:
        print(f"ERROR: {e}")
        print("Manual download: https://hazards.fema.gov/nri/data-resources")
        print("Save the counties CSV as: data/NRI_Table_Counties.csv")
        raise


if __name__ == "__main__":
    download()
