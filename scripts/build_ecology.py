"""Compute the offline Pune wildlife and landscape layers."""
import base64
from io import BytesIO
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from fetch_ecology import cache, read, years, zones, to_geo, Transformer, Path, json

root = Path(__file__).resolve().parents[1]
project = Transformer.from_crs(4326,32643,always_xy=True)
lon,lat = to_geo.transform(*np.meshgrid(305100+200*np.arange(500),2087900-200*np.arange(400)))
land = json.loads((root/'data.js').read_text().split('=',1)[1])

def fires(year):
    records = []
    for d in range(1,366,80):
        source = read(f'fire{year}-{d}')
        records.extend(source['subset'])
    assert len(set(row['modis_date'] for row in records))==46
    count = (np.array([r['data'] for r in records])>=8).sum(0).reshape(source['nrows'],source['ncols'])
    row,col = np.nonzero(count)
    step = float(source['cellsize'])
    north = float(source['yllcorner'])+(source['nrows']-row-.5)*step
    east = float(source['xllcorner'])+(col+.5)*step
    phi = north/6371007.181
    x,y = project.transform(np.degrees(east/(6371007.181*np.cos(phi))),np.degrees(phi))
    result = np.zeros((400,500),int)
    for a,b,n in zip(x,y,count[row,col]):
        if 305000<=a<405000 and 2008000<b<=2088000:
            result[int((2088000-b)//200),int((a-305000)//200)]+=n
    return result

def roads(year):
    im = Image.new('L',(500,400))
    pen = ImageDraw.Draw(im)
    for way in read(f'roads{year}')['elements']:
        x,y = project.transform(*zip(*[(p['lon'],p['lat']) for p in way['geometry']]))
        pen.line(list(zip(np.floor((np.array(x)-305000)/200).astype(int).tolist(),
                          np.floor((2088000-np.array(y))/200).astype(int).tolist())),1)
    return np.array(im)

def lights(year):
    samples = []
    for m in [2,5,8,11]:
        rgba = np.array(Image.open(cache/f'light{year}-{m}.png').convert('RGBA'))
        pixels = rgba[((19-lat)*240).astype(int),((lon-73)*240).astype(int)]
        samples.append(np.where((pixels[:,:,3]>0)&(pixels[:,:,0]>0),pixels[:,:,0],np.nan))
    median = np.nanmedian(samples,axis=0)
    assert np.isfinite(median).all()
    return np.rint(median)

def routes(cost):
    # Illustrative regional transects, with fixed endpoints in UTM kilometres.
    idx = np.arange(cost.size).reshape(cost.shape)
    edges = []
    for dy,dx in [(0,1),(1,0),(1,1),(1,-1)]:
        a = idx[:400-dy,max(0,-dx):500-max(0,dx)].ravel()
        b = a+500*dy+dx
        edges.append((a,b,(cost.flat[a]+cost.flat[b])*.5*np.hypot(dx,dy)))
    i,j,w = (np.concatenate(q) for q in zip(*edges))
    graph = coo_matrix((w,(i,j)),shape=(cost.size,cost.size)).tocsr()
    result = []
    for west,north,east,south in [(330,2069,372,2053),(325,2050,374,2049),(323,2038,368,2032)]:
        start = (2088-north)*2500+(west-305)*5
        end = (2088-south)*2500+(east-305)*5
        dist,prev = dijkstra(graph,directed=False,indices=start,return_predecessors=True)
        path = [end]
        while path[-1]!=start:
            path.append(int(prev[path[-1]]))
        result.append(dict(path=path,cost=round(float(dist[end]),1)))
    return result

def build(year):
    pixels = np.asarray(Image.open(BytesIO(base64.b64decode(land[str(year)]))))
    def share(code): return (pixels==code).reshape(400,5,500,5).mean((1,3))
    trees,urban,water = [share(c) for c in (2,7,1)]
    road,light,fire = roads(year),lights(year),fires(year)
    dense = trees>=.4
    patches,n = ndi.label(dense,np.ones((3,3)))
    large = dense & (np.bincount(patches.ravel())[patches]>=25)
    links = routes(1+5*(1-trees)+15*urban+20*water+6*road+light/64)
    # Low bits encode tree and landscape classes. Separate bytes store light and fire.
    flags = dense*1+large*2+road*4+(urban>=.4)*8+(water>=.4)*16
    data = np.stack([flags,light,fire],axis=-1).astype('uint8')
    stats = []
    for x,y,w in zones:
        r,c = (2088-y)*5,(x-305)*5
        view = np.s_[r:r+w*4,c:c+w*5]
        p,k = ndi.label(dense[view],np.ones((3,3)))
        sizes = np.bincount(p.ravel())[1:]
        stats.append([int(dense[view].sum()),int((sizes>=25).sum()),int(sizes.max(initial=0)),
                      int((dense[view]&road[view].astype(bool)).sum()),int(fire[view].sum()),
                      round(float(light[view].mean()),1),int(road[view].sum())])
    print(year,stats[0],[l['cost'] for l in links],flush=True)
    return dict(grid=base64.b64encode(data.tobytes()).decode(),stats=stats,links=links)

if __name__=='__main__':
    eco = {year:build(year) for year in years}
    eco['observations'] = [{r['name']:r['count'] for r in read(f'gbif0-{key}')['facets'][0]['counts']} for key in [212,359]]
    print(eco['observations'])
    (root/'ecology-data.js').write_text('const ecology = '+json.dumps(eco,separators=(',',':')))
