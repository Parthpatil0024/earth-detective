"""Compare Pune city MODIS windows with Landsat 8 surface temperature."""
from datetime import datetime
import io
import requests
import tifffile
import numpy as np
from build_climate import cache, modis, bands, reduce_grid, Transformer, Path, json

dates = '20170312 20170328 20170413 20170429 20250318 20250403 20250419'.split()
url = 'https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/73.71,18.39,74.00,18.65/1050x975.tif'

def fetch(date):
    path = cache/f'ls-{date}.npy'
    if not path.exists():
        for attempt in range(3):
            try:
                response = requests.get(url, params=dict(collection='landsat-c2-l2',
                    item=f'LC08_L2SP_147047_{date}_02_T1',
                    assets=['lwir11','qa_pixel','qa','cdist']), timeout=120)
                response.raise_for_status()
                a = tifffile.imread(io.BytesIO(response.content))
                assert a.shape == (975,1050,5)
                np.save(path,a)
                break
            except Exception:
                if attempt == 2:
                    raise
    print(date,flush=True)

def download():
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(fetch,dates))

def city_grid():
    lon,lat = np.meshgrid(73.71+(np.arange(1050)+.5)*.29/1050,
                          18.65-(np.arange(975)+.5)*.26/975)
    x,y = Transformer.from_crs(4326,32643,always_xy=True).transform(lon,lat)
    col,row = np.floor(x/1000).astype(int)-366,2060-np.ceil(y/1000).astype(int)
    inside = (col>=0)&(col<25)&(row>=0)&(row<20)
    return np.where(inside,row*25+col,500)

def scene(date,grid):
    dn,bits,error,distance,mask = np.load(cache/f'ls-{date}.npy').transpose(2,0,1)
    valid = (mask>0)&(dn>0)&((bits&63)==0)&(error>=0)&(error<=300)&(distance>=100)
    n = np.bincount(grid[valid],minlength=501)
    total = np.bincount(grid.ravel(),minlength=501)
    assert total[:500].min()>1000
    sums = np.bincount(grid[valid],weights=dn[valid]*.00341802+149-273.15,minlength=501)
    return np.where(n>=.7*total,sums/np.maximum(n,1),np.nan)[:500]

def check():
    from build_climate import heat_mask
    grid = city_grid()
    city = np.arange(8000).reshape(80,100)[28:48,61:86].ravel()
    def read(name):
        return json.loads((Path(__file__).resolve().parents[1] / f'{name}-data.js').read_text().split('=',1)[1])
    quality,seasons = read('quality'),read('climate')
    urban = np.array(quality['urban'])[city]
    report = {}
    for relaxed in (False,True):
        cohort = np.array([(quality['relaxed'][y] if relaxed else s[0],*s[1:])
                           for y,s in seasons.items()],float)
        keep = np.isfinite(cohort).all(axis=(0,1))[city] & urban
        differences = []
        for stamp in dates:
            date = datetime.strptime(stamp,'%Y%m%d')
            window = (date.timetuple().tm_yday-65)//8
            t,q = [modis(date.year,b)[window] for b in bands[:2]]
            heat = np.where(heat_mask(t,q,relaxed),t*.02-273.15,np.nan)
            delta = np.array(reduce_grid(heat,2),float)[city]-scene(stamp,grid)
            differences.append(np.where(keep,delta,np.nan))
        d = np.array(differences)
        report['relaxed' if relaxed else 'strict'] = dict(
            pairs=int(np.isfinite(d).sum()),cells=int(np.isfinite(d).any(axis=0).sum()),
            byDate=dict(zip(dates,np.isfinite(d).sum(axis=1).tolist())),
            bias=round(float(np.nanmean(d)),2),mae=round(float(np.nanmean(abs(d))),2))
    print(report)
    (Path(__file__).resolve().parents[1] / 'landsat-data.js').write_text('const landsatCheck = '+json.dumps(report,allow_nan=False))

if __name__=='__main__':
    download()
    check()
