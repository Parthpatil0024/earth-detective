"""Compile a curated public-record catalogue and neighbourhood statistics."""
import base64, json
from io import BytesIO
from pathlib import Path
import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy.spatial import cKDTree
import requests

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT/'.observations'
CACHE.mkdir(exist_ok=True)
AGENDA = 'https://environmentclearance.nic.in/writereaddata/FormB/agenda/'
SEAC = AGENDA+'30122020MXC56WBXFinalMom113.pdf#page='
PMRDA = 'https://www.pmrda.gov.in/en/'
project = Transformer.from_crs(4326,32643,always_xy=True)
layers = json.loads((ROOT/'data.js').read_text().split('=',1)[1])
images = [np.array(Image.open(BytesIO(base64.b64decode(layers[str(y)])))) for y in [2017,2021,2025]]
records = []

def point(m,s,n,t):
    return [round(73+n/60+t/3600,7),round(18+m/60+s/3600,7)]

def add(title,kind,agency,date,event,source,coords,shape='Point',**extra):
    lines = coords if shape=='MultiLineString' else [[p] for p in coords] if shape=='MultiPoint' else [[coords]]
    paths = [np.array([project.transform(*p) for p in line]) for line in lines]
    nodes = np.vstack(paths)
    assert (nodes.min(0)>[307000,2010000]).all() and (nodes.max(0)<[403000,2086000]).all()
    # Sample each mapped rail segment at <=5 m intervals, preserving gaps.
    samples = [nodes]
    for path in paths:
        for a,b in zip(path,path[1:]):
            samples.append(np.linspace(a,b,max(2,int(np.ceil(np.linalg.norm(a-b)/5))+1)))
    tree = cKDTree(np.vstack(samples))
    x,y = np.meshgrid(305020+40*np.arange(2500),2087980-40*np.arange(2000))
    valid = ((x>=nodes[:,0].min()-2000)&(x<=nodes[:,0].max()+2000)&
             (y>=nodes[:,1].min()-2000)&(y<=nodes[:,1].max()+2000))
    dist = tree.query(np.column_stack((x[valid],y[valid])))[0]
    summary = {}
    for radius in [500,1000,2000]:
        near = dist<=radius
        stats = []
        for im in images:
            counts = np.bincount(im[valid][near], minlength=12)
            stats.append([int(near.sum()),*[int(counts[k]) for k in (7,2,5,1,11)]])
        summary[radius]=stats
    props=dict(title=title,category=kind,organisation=agency,date=date,event=event,source=source,**extra)
    records.append(dict(feature=dict(type='Feature',geometry=dict(type=shape,coordinates=coords),properties=props),
                        paths=[(p/1000).round(4).tolist() for p in paths],stats=summary))

osm = CACHE/'metro-lines.json'
if not osm.exists():
    q='[out:json][timeout:60];relation["route"="subway"](18.45,73.73,18.69,73.96);out geom;'
    r=requests.get('https://overpass-api.de/api/interpreter',params={'data':q},headers={'User-Agent':'EarthDetectivePune/1.0 (urban change study)'},timeout=100)
    r.raise_for_status()
    osm.write_bytes(r.content)
doc=json.loads(osm.read_bytes())
def metro(number,title,agency,date,event,source,ids):
    relations={r['id']:r for r in doc['elements']}
    tracks={}
    for rid in ids:
        for member in relations[rid]['members']:
            if member['type']=='way' and member['role']=='':
                tracks[member['ref']]=[[p['lon'],p['lat']] for p in member['geometry']]
    assert tracks
    add('Line '+str(number)+' · '+title,'metro',agency,date,event,source,list(tracks.values()),'MultiLineString',
        line=number,relations=ids,geometrySource='https://www.openstreetmap.org/relation/'+str(ids[0]),
        geometryDate=doc['osm3s']['timestamp_osm_base'][:10])

metro(3,'Pink · Maan via Hinjawadi–Shivajinagar','PMRDA · Public–private partnership','2021-11-25','work',
      PMRDA+'pune-metro-line-3/maan-hinjawadi-shivajinagar-metro-line/',[21871930,21872220])
add('Eastern Ring Road · Urse / Solu','public','MSRDC','2022-09','review',
    AGENDA+'14_Oct_2022_17175124347316933229MoMDay2FR1.pdf#page=47',
    [point(42,41.62,39,6.60),point(39,58.18,56,5.98)],'MultiPoint')
add('Lion & Tiger Point · Lonavala','tourism','PMRDA','2023-09-21','decision',PMRDA+'lonavala-skywalk/',
    [73.3862177,18.6994094],geometrySource='https://www.tripopola.com/location/lonavala/lions-point-lonavala/13917')
add('Arofine Polymers · Chakan','industry','Arofine Polymers Pvt Ltd','2022-12','expansion',
    AGENDA+'0402202382552984235MoMDay1F.pdf#page=11',point(44,37.43,48,7.17))
add('HMIL plant · Talegaon','industry','Hyundai Motor India Ltd','2026-06-15','review',
    AGENDA+'1007202674328778%28782071%29MINUTESOF344PART-B.pdf#page=45',point(47,12.36,41,19.90))

# SEAC-3 meeting 113. Do not infer construction dates from appraisal dates.
for page,title,kind,agency,event,location in [
 (52,'Blue Ridge · Hinjawadi','mixed','Paranjape Schemes (Construction) Ltd','expansion',(34,41.30,44,37.67)),
 (39,'Survey 47/1/A · Maan','housing','Galina Consultancy Services','review',(34,26.17,43,23.69)),
 (62,'Amar Tech Park · Balewadi','business','Citypoint Constructions LLP','expansion',(34,34.07,45,54.70)),
 (73,'Survey 87/A · Baner','business','Baner 87 Realty','amendment',(33,48.45,46,35.37)),
 (31,'Swargate transit hub','public','MMRCL · Pune Metro','review',(29,58.21,51,28.17)),
 (43,'Kohinoor World Business Center · Pimpri','business','H Fillunger and Company','review',(38,5.59,47,58.08)),
 (27,'Mont Vert Grande · Pashan','mixed','Niraj Kumar Associates','expansion',(32,23.74,47,3.78)),
 (58,'Survey 21 · Punawale','mixed','Vilas Javdekar Infinitee Developers','amendment',(37,12.23,44,16.07)),
 (48,'Survey 9 & 10 · Tathawade','housing','Rising Associate','review',(37,32.96,45,36.27)),
 (89,'Bhugaon · Mulshi','mixed','Kakade Estate Developers','review',(30,26.53,44,51.57)),
 (9,'Diamond Tower · Ravet','housing','Diamond Associates and Diamond Developers','review',(39,17.02,45,19.63)),
 (5,'Green Park · Fursungi','housing','Malpani Properties','review',(28,21.85,58,19.62)),
 (101,'Bella Casa · Ambegaon','housing','Kakkad Group','review',(27,16.86,50,3.54)),
 (93,'Parvatara · Kiwale','housing','Saakshi Constructions','expansion',(39,48.83,44,9.89)),
 (105,'Rhythm County','mixed','Majestique Risingsun LLP','amendment',(27,54.57,56,14.36))
]:
    add(title,kind,agency,'2020-12',event,SEAC+str(page),point(*location))
metro(1,'Purple · PCMC–Swargate','Maha Metro','2024-09-29','swargate',
      'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2060064',[13917122,13917123])
metro(2,'Aqua · Vanaz–Ramwadi','Maha Metro','2024-03-06','ramwadi',
      'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2011999',[13916704,13916710])
(ROOT/'projects-data.js').write_text('const projects = '+json.dumps(records,separators=(',',':')),encoding='utf8')
print(len(records),'projects')
for p in records:
    if p['feature']['properties']['category']=='metro': print(p['feature']['properties']['title'],p['stats'][1000])
