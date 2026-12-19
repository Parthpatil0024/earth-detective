from datetime import datetime, timezone
from base64 import b64encode
import json
from io import BytesIO
from pathlib import Path
import requests
from PIL import Image
import numpy as np

URL = "https://ic.imagery1.arcgis.com/arcgis/rest/services/Sentinel2_10m_LandCover/ImageServer/exportImage"
layers = {}
for year in (2017, 2021, 2025):
    params = dict(bbox="305000,2008000,405000,2088000", bboxSR=32643, imageSR=32643,
                  size="2500,2000", format="tiff", pixelType="U8", f="image",
                  interpolation="RSP_NearestNeighbor", renderingRule='{"rasterFunction":"None"}',
                  time=int(datetime(year,7,1,tzinfo=timezone.utc).timestamp()*1000))
    r = requests.get(URL, params=params, timeout=120)
    print(year, r.status_code, len(r.content),flush=True)
    r.raise_for_status()
    a = np.asarray(Image.open(BytesIO(r.content)))
    print(a.shape,np.unique(a,return_counts=True),flush=True)
    assert a.shape == (2000,2500) and np.isin(a,[0,1,2,4,5,7,8,9,10,11,255]).all()
    buf = BytesIO()
    Image.fromarray(a).save(buf,format="PNG")
    layers[year] = b64encode(buf.getvalue()).decode()
(Path(__file__).resolve().parents[1] / "data.js").write_text("const layers = " + json.dumps(layers))
