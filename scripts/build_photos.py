"""Project Copernicus Sentinel-2 natural colour imagery onto the Pune study grid."""
import base64, json
from pathlib import Path
from io import BytesIO
import numpy as np
import requests
from PIL import Image
from scipy.ndimage import map_coordinates
from pyproj import Transformer

root=Path(__file__).resolve().parents[1]
cache=root/'.observations'
cache.mkdir(exist_ok=True)
scenes={
  2017:['S2A_MSIL2A_20170321T052641_R105_T43QCA_20210209T001838','S2A_MSIL2A_20170324T053641_R005_T43QCA_20210209T011330'],
  2025:['S2B_MSIL2A_20250324T052649_R105_T43QCA_20250324T074123','S2C_MSIL2A_20250322T053701_R005_T43QCA_20250322T101913']
}
project=Transformer.from_crs(32643,4326,always_xy=True)
photos={}
for year,items in scenes.items():
    out=np.zeros((2000,2500,3),np.uint8)
    filled=np.zeros((2000,2500),bool)
    for item in items:
        path=cache/(item+'.png')
        if not path.exists():
            url='https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/73.14,18.14,74.12,18.9/2500x2000.png'
            r=requests.get(url,params=dict(collection='sentinel-2-l2a',item=item,assets='visual'),timeout=180)
            r.raise_for_status()
            assert r.content.startswith(b'\x89PNG'),r.content[:100]
            path.write_bytes(r.content)
        src=np.asarray(Image.open(path).convert('RGBA'))
        for start in range(0,2000,100):
            x,y=np.meshgrid(305020+40*np.arange(2500),2087980-40*np.arange(start,start+100))
            lon,lat=project.transform(x,y)
            ij=[(18.9-lat)*src.shape[0]/.76-.5,(lon-73.14)*src.shape[1]/.98-.5]
            rgb=np.stack([map_coordinates(src[:,:,i],ij,order=1) for i in range(3)],axis=-1)
            dest=out[start:start+100]
            valid=(map_coordinates(src[:,:,3],ij,order=0)>0)&~filled[start:start+100]
            dest[valid]=rgb[valid]
            filled[start:start+100]|=valid
        missing=(~filled).sum()
        print(item,missing,flush=True)
        if not missing:break
    assert missing<=10
    out[~filled]=[158,158,158]
    buf=BytesIO()
    Image.fromarray(out).save(buf,format='JPEG',quality=89)
    photos[year]=base64.b64encode(buf.getvalue()).decode()
(root/'photos.js').write_text('const photos = '+json.dumps(photos))
