"""Build terrain on the same 40 m UTM grid as the Pune land cover."""
from pathlib import Path
from io import BytesIO
import base64
import heapq
import requests
import numpy as np
from scipy import ndimage as ndi
from PIL import Image
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.observations'
CACHE.mkdir(exist_ok=True)

def tile(east):
    path = CACHE / f'{east}.tif'
    if not path.exists():
        name = f'Copernicus_DSM_COG_10_N18_00_E0{east}_00_DEM'
        response = requests.get(f'https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif', timeout=180)
        response.raise_for_status()
        path.write_bytes(response.content)
    with Image.open(path) as img:
        assert img.size == (3600,3600) and img.mode == 'F'
        return np.asarray(img)

def heights():
    source = np.hstack([tile(73),tile(74)])
    project = Transformer.from_crs(32643,4326,always_xy=True)
    # 8 km halo reduces artefacts from cropped catchments.
    z = np.empty((2400,2900),np.float32)
    for start in range(0,2400,100):
        x,y = np.meshgrid(297020+40*np.arange(2900),2095980-40*np.arange(start,start+100))
        lon,lat = project.transform(x,y)
        assert lon.min()>73 and lon.max()<75 and lat.min()>18 and lat.max()<19
        z[start:start+100] = ndi.map_coordinates(source,[(19-lat)*3600,(lon-73)*3600],order=1)
    assert np.isfinite(z).all() and z.min()>-20 and z.max()<1800
    return z

def drainage(z):
    # Priority flood. On level sections, follow the first path to a lower outlet.
    h,w = z.shape
    level = z.ravel().tolist()
    parent = [-1]*len(level)
    seen = bytearray(len(level))
    edge = np.ones_like(z,dtype=bool)
    edge[1:-1,1:-1] = False
    queue = [(level[i],i) for i in np.flatnonzero(edge).tolist()]
    heapq.heapify(queue)
    for _,i in queue:
        seen[i] = 1
    order = []
    steps = [-1,1,-w,w,-w-1,-w+1,w-1,w+1]
    while queue:
        height,i = heapq.heappop(queue)
        order.append(i)
        for step in steps:
            j = i+step
            if 0<=j<len(level) and not seen[j]:
                seen[j] = 1
                parent[j] = i
                level[j] = max(height,level[j])
                heapq.heappush(queue,(level[j],j))
    # Replace uphill spill paths with steepest downhill paths where possible.
    filled = np.array(level).reshape(h,w)
    best = np.zeros_like(filled)
    receivers = np.array(parent)
    for step,(dy,dx) in zip(steps,[(0,-1),(0,1),(-1,0),(1,0),(-1,-1),(-1,1),(1,-1),(1,1)]):
        slope = (filled-np.roll(filled,(-dy,-dx),(0,1)))/np.hypot(dx,dy)
        take = (slope>best)&~edge
        best[take] = slope[take]
        idx = np.flatnonzero(take)
        receivers[idx] = idx+step
    counts = [1]*len(level)
    for i in reversed(order):
        j = receivers[i]
        if j>=0:
            counts[j] += counts[i]
    cells = np.array(counts).reshape(h,w)
    assert cells[edge].sum()==z.size
    return cells*.0064

if __name__=='__main__':
    z = heights()
    smooth = ndi.gaussian_filter(z,1)
    slope = np.degrees(np.arctan(np.hypot(*np.gradient(smooth,40))))
    area = drainage(smooth.reshape(1200,2,1450,2).mean(axis=(1,3)))
    paths = (area>=5).repeat(2,0).repeat(2,1)
    dist = ndi.distance_transform_edt(~paths)*40
    cut = np.s_[200:-200,200:-200]
    # Encode elevation in 6 m steps, floor slope so integer thresholds are exact.
    height = np.maximum(0,np.rint(z[cut]/6))
    assert height.max()<256
    data = np.dstack([height,np.floor(slope[cut]),np.select(
        [dist[cut]==0,dist[cut]<=200,dist[cut]<=400],[3,2,1],default=0)]).astype('uint8')
    buf = BytesIO()
    Image.fromarray(data).save(buf,format='PNG')
    (ROOT/'terrain-data.js').write_text("const terrainPNG = '"+base64.b64encode(buf.getvalue()).decode()+"'")
    print('Elevation range',z[cut].min(),z[cut].max(),'m')
    print('Drainage bins',np.bincount(data[:,:,2].ravel()))
