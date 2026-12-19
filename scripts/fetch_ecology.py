from pathlib import Path
import requests, json, time, gzip
from pyproj import Transformer

cache = Path(__file__).resolve().parents[1] / '.observations'
cache.mkdir(exist_ok=True)
years = [2017,2021,2025]
zones = [(305,2088,100),(313,2062,35),(315,2085,35),(352,2069,30),
         (350,2048,30),(366,2060,25),(375,2064,30)]
to_geo = Transformer.from_crs(32643,4326,always_xy=True)

def download(path,url,params):
    dest = cache / (path+'.gz')
    if dest.exists(): return
    for n in range(4):
        try:
            r = requests.get(url,params=params,headers={'User-Agent':'EarthDetectivePune/1.0 (educational map study)','Accept':'application/json'},timeout=110)
            r.raise_for_status()
            body = r.json()
            assert isinstance(body,dict) and 'remark' not in body, str(body)[:180]
            dest.write_bytes(gzip.compress(r.content))
            print(path,len(r.content),flush=True)
            return
        except Exception as error:
            print(str(error)[:160],flush=True)
            if n==3: raise
            time.sleep(3*2**n)

def read(path):
    return json.loads(gzip.decompress((cache/(path+'.gz')).read_bytes()))

def wildlife():
    for i,(x,y,w) in enumerate(zones[:1]):
        corners = [(x,y),(x,y-w*.8),(x+w,y-w*.8),(x+w,y),(x,y)]
        coords = [to_geo.transform(a*1000,b*1000) for a,b in corners]
        polygon = 'POLYGON(('+','.join(f'{a:.6f} {b:.6f}' for a,b in coords)+'))'
        for taxon in [359,212]:
            download(f'gbif{i}-{taxon}','https://api.gbif.org/v1/occurrence/search',
                     dict(geometry=polygon,taxonKey=taxon,year='2017,2025',limit=0,
                          basisOfRecord='HUMAN_OBSERVATION',occurrenceStatus='PRESENT',
                          hasGeospatialIssue='false',facet='year',facetLimit=12))
            time.sleep(3)

def lights():
    for year in years:
        for month in [2,5,8,11]:
            path = cache / f'light{year}-{month}.png'
            if path.exists(): continue
            p = dict(SERVICE='WMS',VERSION='1.1.1',REQUEST='GetMap',
                     LAYERS='VIIRS_SNPP_GapFilled_BRDF_Corrected_DayNightBand_Radiance',
                     STYLES='',SRS='EPSG:4326',BBOX='73,18,74.2,19',WIDTH=288,HEIGHT=240,
                     FORMAT='image/png',TIME=f'{year}-{month:02}-15')
            r = requests.get('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi',params=p,timeout=60)
            r.raise_for_status()
            assert r.content.startswith(b'\x89PNG')
            path.write_bytes(r.content)
            print(path.name,flush=True)

def fires():
    for year in years:
        for day in range(1,366,80):
            download(f'fire{year}-{day}','https://modis.ornl.gov/rst/api/v1/MOD14A2/subset',
                     dict(latitude=18.51,longitude=73.63,band='FireMask',kmAboveBelow=49,
                          kmLeftRight=74,startDate=f'A{year}{day:03}',endDate=f'A{year}{min(day+72,365):03}'))

def roads():
    for year in years:
        query = f'[out:json][timeout:90][date:"{year}-12-31T23:59:59Z"];way["highway"~"^(motorway|trunk|primary|secondary)$"](18.12,73.12,18.91,74.14);out geom qt;'
        download(f'roads{year}','https://overpass-api.de/api/interpreter',dict(data=query))

if __name__=='__main__':
    lights()
    wildlife()
    fires()
    roads()
