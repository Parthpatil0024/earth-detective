import json, time, gzip
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests

cache = (Path(__file__).resolve().parents[1] / '.observations')
cache.mkdir(exist_ok=True)
years = range(2017, 2026)
bands = ['LST_Day_1km','QC_Day','250m_16_days_NDVI','250m_16_days_pixel_reliability']

def fetch(item):
    year, band = item
    target = cache / f'{year}-{band}.json.gz'
    if target.exists(): return
    product = 'MOD13Q1' if band.startswith('250') else 'MOD11A2'
    for attempt in range(4):
        try:
            r = requests.get(f'https://modis.ornl.gov/rst/api/v1/{product}/subset',
                params=dict(latitude=18.51,longitude=73.63,band=band,startDate=f'A{year}065',
                            endDate=f'A{year}120',kmAboveBelow=49,kmLeftRight=64),
                headers={'Accept':'application/json'}, timeout=100)
            r.raise_for_status()
            assert len(r.json()['subset']) == (4 if product=='MOD13Q1' else 7)
            target.write_bytes(gzip.compress(r.content))
            print(year,band,'OK',flush=True)
            return
        except Exception as exc:
            print(year,band,exc,r.text[:100] if 'r' in locals() else '',flush=True)
            time.sleep(2**attempt)

if __name__=='__main__':
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(fetch,[(y,b) for y in years for b in bands]))
