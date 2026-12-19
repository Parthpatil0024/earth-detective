"""Prepare lazy 10 km Sentinel-2 tiles for both local files and static hosting."""
from pathlib import Path
from io import BytesIO
import base64
from concurrent.futures import ThreadPoolExecutor
import time
import numpy as np
import requests
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import map_coordinates

root = Path(__file__).resolve().parents[1]
cache = root / '.observations'
tiles = root / 'detail'
transform = Transformer.from_crs(32643,4326,always_xy=True)
sources = {
    2017: 'S2A_MSIL2A_20170321T052641_R105_T43QCA_20210209T001838',
    2025: 'S2B_MSIL2A_20250324T052649_R105_T43QCA_20250324T074123'
}

def build(args):
    year, col, row = args
    x0 = 305000 + col*20000
    y0 = 2088000 - row*20000
    west,south,east,north = transform.transform_bounds(x0-40,y0-20040,x0+20040,y0+40)
    path = cache / f'detail-{year}-{col}-{row}.jpg'
    if not path.exists():
        url = f'https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/{west},{south},{east},{north}/2048x2048.jpg'
        for attempt in range(5):
            try:
                r = requests.get(url,params=dict(collection='sentinel-2-l2a',item=sources[year],assets='visual'),timeout=100)
                r.raise_for_status()
                image = Image.open(BytesIO(r.content))
                image.load()
                assert image.size == (2048,2048)
                path.write_bytes(r.content)
                break
            except Exception as exc:
                print(year,col,row,str(exc)[:110],flush=True)
                if attempt==4: raise
                time.sleep(3*2**attempt)
    src = np.asarray(Image.open(path).convert('RGB'))
    for i in range(2):
        for j in range(2):
            x,y = np.meshgrid(x0+i*10000+5+10*np.arange(1000),y0-j*10000-5-10*np.arange(1000))
            lon,lat = transform.transform(x,y)
            ij = [(north-lat)*2048/(north-south)-.5,(lon-west)*2048/(east-west)-.5]
            rgb = np.stack([map_coordinates(src[:,:,k],ij,order=1) for k in range(3)],axis=2)
            assert rgb.mean()>10 and (rgb.max(axis=2)==0).mean()<.01
            buf = BytesIO()
            Image.fromarray(rgb).save(buf,format='WEBP',quality=88,method=2)
            key = f'{year}-{2*col+i}-{2*row+j}'
            payload = base64.b64encode(buf.getvalue()).decode()
            (tiles/(key+'.js')).write_text(f"receiveDetail('{key}','{payload}')\n")
    print(year,col,row,'ready',flush=True)

if __name__=='__main__':
    cache.mkdir(exist_ok=True)
    tiles.mkdir(exist_ok=True)
    jobs = [(y,i,j) for i in [3,2,1,4,0] for j in [1,2,0,3] for y in sources]
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(build,jobs))
