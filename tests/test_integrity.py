"""Offline checks for the published grid and source-derived summaries."""
import base64
import io
import json
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]

def read(filename):
    return json.loads((root/filename).read_text(encoding='utf8').split('=',1)[1])

class Integrity(unittest.TestCase):
    def test_land(self):
        layers = read('data.js')
        grids = {year:np.asarray(Image.open(io.BytesIO(base64.b64decode(data))))
                 for year,data in layers.items()}
        self.assertEqual(set(grids),{'2017','2021','2025'})
        for grid in grids.values():
            self.assertEqual(grid.shape,(2000,2500))
        built = grids['2017']==7
        self.assertAlmostEqual(((grids['2025']==7)&~built).sum()*.0016,536.52,2)
        urban = built.reshape(80,25,100,25).mean((1,3))>=.5
        self.assertEqual(urban.ravel().tolist(),read('quality-data.js')['urban'])

    def test_climate(self):
        seasons = read('climate-data.js')
        quality = read('quality-data.js')
        years = list(map(str,range(2017,2026)))
        self.assertEqual(list(seasons),years)
        s = np.array(list(seasons.values()),float)
        self.assertEqual(s.shape,(9,3,8000))
        broad = s.copy()
        broad[:,0] = [quality['relaxed'][y] for y in years]
        self.assertFalse((np.isfinite(s)&~np.isfinite(broad)).any())
        city = np.arange(8000).reshape(80,100)[28:48,61:86].ravel()
        urban = np.array(quality['urban'])[city]
        self.assertEqual(urban.sum(),339)
        for data,n,c,u in [(s,7615,293,149),(broad,7871,500,339)]:
            valid = np.isfinite(data).all((0,1))
            self.assertEqual((valid.sum(),valid[city].sum(),(valid[city]&urban).sum()),(n,c,u))
        common = np.isfinite(s).all((0,1))
        delta = np.rint((s[-1,1,common]-s[0,1,common])*10000)
        heat = s[-1,0,common]-s[0,0,common]
        loss,stable = heat[delta<=-500],heat[abs(delta)<=100]
        self.assertEqual((len(loss),len(stable)),(72,586))
        self.assertAlmostEqual(loss.mean()-stable.mean(),.94,2)

    def test_landsat(self):
        report = read('landsat-data.js')
        for key,n,c in [('strict',931,149),('relaxed',2086,339)]:
            r = report[key]
            self.assertEqual((r['pairs'],r['cells']),(n,c))
            self.assertEqual(len(r['byDate']),7)
            self.assertEqual(sum(r['byDate'].values()),n)
            self.assertTrue(abs(r['bias'])<=r['mae']<20)

    def test_projects(self):
        records = read('projects-data.js')
        props = [r['feature']['properties'] for r in records]
        self.assertEqual(len({p['title'] for p in props}),22)
        self.assertEqual(sorted(p['line'] for p in props if p['category']=='metro'),[1,2,3])
        for name in ['Mont Vert Grande','Parvatara']:
            self.assertEqual([p['event'] for p in props if p['title'].startswith(name)],['expansion'])

    def test_tiles(self):
        for year in [2017,2025]:
            for x in range(10):
                for y in range(8):
                    key = f'{year}-{x}-{y}'
                    text = (root/'detail'/f'{key}.js').read_text().strip()
                    self.assertTrue(text.startswith(f"receiveDetail('{key}','"))
                    with Image.open(io.BytesIO(base64.b64decode(text.split("'")[3],validate=True))) as tile:
                        self.assertEqual((tile.format,tile.size),('WEBP',(1000,1000)))
                        tile.load()

if __name__=='__main__':
    unittest.main()
