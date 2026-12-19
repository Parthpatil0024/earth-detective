from observations import cache, years, bands, json, gzip, Path
import numpy as np
from pyproj import Transformer

# Sample sixteen locations per 1 km square, then average into common cells.
x, y = np.meshgrid(305125+250*np.arange(400), 2087875-250*np.arange(320))
lon, lat = Transformer.from_crs(32643,4326,always_xy=True).transform(x,y)
sy = np.radians(lat)*6371007.181
sx = np.radians(lon)*6371007.181*np.cos(np.radians(lat))

def reduce_grid(data, precision):
    block = data.reshape(80,4,100,4)
    count = np.isfinite(block).sum(axis=(1,3))
    values = np.nansum(block,axis=(1,3))/np.maximum(1,count)
    return [round(v,precision) if n>=12 else None for v,n in zip(values.flat,count.flat)]

def modis(year, band):
    doc = json.loads(gzip.decompress((cache/f'{year}-{band}.json.gz').read_bytes()))
    step = float(doc['cellsize'])
    col = np.floor((sx-float(doc['xllcorner']))/step).astype(int)
    row = doc['nrows']-1-np.floor((sy-float(doc['yllcorner']))/step).astype(int)
    valid = (col>=0)&(row>=0)&(col<doc['ncols'])&(row<doc['nrows'])
    records = sorted(doc['subset'],key=lambda d:d['modis_date'])
    assert [d['modis_date'] for d in records]==[f'A{year}{i:03}' for i in range(65,121,8 if band in bands[:2] else 16)]
    grid = np.array([d['data'] for d in records]).reshape(-1,doc['nrows'],doc['ncols'])
    return np.where(valid,grid[:,np.where(valid,row,0),np.where(valid,col,0)],-9999)

def composite(a,mask,minimum):
    count = mask.sum(axis=0)
    return np.where(count>=minimum,np.where(mask,a,0).sum(axis=0)/np.maximum(count,1),np.nan)

def heat_mask(temp,qc,relaxed=False):
    return (temp>=7500)&(qc>=0)&((qc&3)<=int(relaxed))&((qc>>6)<=1)

def build(year):
    temp, qc, ndvi, reliability = [modis(year,b) for b in bands]
    heat = composite(temp*.02-273.15,heat_mask(temp,qc),3)
    relaxed = composite(temp*.02-273.15,heat_mask(temp,qc,True),3)
    green = composite(ndvi*.0001,(ndvi>=-2000)&(ndvi<=10000)&np.isin(reliability,[0,1]),2)
    rain = sum(np.load(cache/f'{year}-{m}.npy') for m in ['03','04'])
    assert lon.min()>73 and lon.max()<75 and lat.min()>18 and lat.max()<19
    water = rain[((19-lat)*20).astype(int),((lon-73)*20).astype(int)]
    result = [reduce_grid(heat,2),reduce_grid(green,4),reduce_grid(water,2)]
    print(year,[(len(v)-v.count(None),round(np.mean([n for n in v if n!=None]),4)) for v in result])
    return result,reduce_grid(relaxed,2)

if __name__=='__main__':
    import base64, io
    from PIL import Image
    layers = json.loads((Path(__file__).resolve().parents[1] / 'data.js').read_text().split('=',1)[1])
    land = np.asarray(Image.open(io.BytesIO(base64.b64decode(layers['2017']))))
    urban = (land==7).reshape(80,25,100,25).sum((1,3))>=313
    data, relaxed = {}, {}
    for year in years:
        data[year],relaxed[year] = build(year)
    quality = dict(urban=urban.ravel().tolist(),relaxed=relaxed)
    (Path(__file__).resolve().parents[1] / 'quality-data.js').write_text('const qualityData = '+json.dumps(quality,separators=(',',':')))
    (Path(__file__).resolve().parents[1] / 'climate-data.js').write_text('const seasons = '+json.dumps(data,separators=(',',':')))
