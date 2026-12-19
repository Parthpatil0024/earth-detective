from observations import cache, years, requests, gzip, time
import numpy as np
from PIL import Image
from io import BytesIO

for year in years:
    for month in ('03','04'):
        path = cache / f'{year}-{month}.npy'
        if path.exists(): continue
        url = f'https://data.chc.ucsb.edu/products/CHIRPS/v2.0/global_monthly/tifs/chirps-v2.0.{year}.{month}.tif.gz'
        for retry in range(4):
            try:
                r = requests.get(url, timeout=90)
                r.raise_for_status()
                img = Image.open(BytesIO(gzip.decompress(r.content)))
                assert img.size==(7200,2000) and img.mode=='F'
                # 73-75 E, 18-19 N
                a = np.asarray(img.crop((5060,620,5100,640)))
                assert np.all(a>=0)
                np.save(path,a)
                print(year,month,a.mean(),flush=True)
                break
            except Exception as exc:
                print(repr(exc),flush=True)
                if retry==3: raise
                time.sleep(3)
