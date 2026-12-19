# Earth Detective | Pune & the Western Ghats

What was on the land before Pune expanded? Explore satellite-derived maps for 2017, 2021 and 2025 in seven overlapping study areas.

![Explore Hinjawadi](docs/images/explore.png)

## Try it

Extract the complete archive and open `index.html` in a browser. Keep the JavaScript files and the `detail/` directory in place. No account, installation or internet connection is needed. GitHub Pages can serve the repository root directly.

**Explore** starts in Hinjawadi. Search 27 approximate place centres, choose a story or tap any point. Drag the white line between the two satellite views. Switch to land cover to read the annual classifications. Save a [sample-style report](docs/images/hinjawadi.png) as a PNG or share through a supported device. Explore includes English, Marathi and Hindi. Research uses English.

The yellow square encloses 125 × 125 samples on the 40 m grid. The 5 km square moves inward at map edges. Figures describe the whole square even when panning or zooming. Changes are calculated before rounding. Neighbourhood and administrative boundaries can differ from this square.

**Research** opens the [regional dashboard](docs/images/preview.png). Place labels and four study windows were corrected to align better with the UTM grid. Local ecology statistics and the illustrative route endpoints have been recomputed. Use this version for comparisons.

## Repository layout

| Location | Contents |
|---|---|
| `index.html` and root `*.js` | Browser app and bundled data used by the static deployment |
| `detail/` | Satellite tiles loaded on demand |
| `docs/images/` | Screenshots and sample report linked from this README |
| `scripts/` | Data downloads and processing scripts |
| `tests/` | Offline integrity checks and browser tests |
| `.observations/` and `.test-output/` | Local data cache and test images excluded from Git |

Run the commands below from the repository root.

## Development projects

In **Explore**, switch on **Projects**. Tap a location to see the five nearest records in the selected category. Select a project from the list or map to see its source, documented milestone and annual land cover within 500 m, 1 km or 2 km. Switch between satellite photos and land cover without losing the overlay. Save a CSV for the chosen distance or download all records as GeoJSON.

![Blue Ridge project and Metro Line 3 near Hinjawadi](docs/images/projects.png)

The catalogue contains 22 manually reviewed records. It is neither exhaustive nor a register of current approval status. Pins and tracks appear on both sides of the comparison as geographic references. They do not indicate whether work was underway in either photograph. Line 3 uses a fieldwork start milestone. The dates for Lines 1 and 2 refer to the opening of specific sections. Review dates are not evidence of a construction start or completion. The Talegaon review postdates all three maps.

Select **Projects → Metro lines** to see Purple (PCMC–Swargate), Aqua (Vanaz–Ramwadi) and Pink (Maan via Hinjawadi–Shivajinagar). The comparison shows the share of all sampled cells near each mapped alignment classified as built-up. Areas shared between lines are included separately in each line's figures. Pick a line for area estimates and CSV export. Both directions are taken from OpenStreetMap route relations, excluding stops and platform members. This replaces the earlier name-based Line 3 selection. [Maha Metro extensions](https://punemetrorail.org/project-profile) and [Phase 2 corridors](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2194691) are listed separately without estimated alignments.

![Pune Metro comparison](docs/images/metro.png)

- Maharashtra [SEAC-3 meeting 113](https://environmentclearance.nic.in/writereaddata/FormB/agenda/30122020MXC56WBXFinalMom113.pdf) supplies 15 project points, including Blue Ridge on page 52. The app links to individual document pages. Several entries with suspiciously repeated coordinates were omitted.
- [Chakan](https://environmentclearance.nic.in/writereaddata/FormB/agenda/0402202382552984235MoMDay1F.pdf#page=11) and [Talegaon](https://environmentclearance.nic.in/writereaddata/FormB/agenda/1007202674328778%28782071%29MINUTESOF344PART-B.pdf#page=45) use industrial appraisal records. [Lion and Tiger Point](https://www.pmrda.gov.in/en/lonavala-skywalk/) uses a nearby [landmark](https://www.tripopola.com/location/lonavala/lions-point-lonavala/13917) rather than a surveyed site.
- The [MSRDC eastern alignment](https://environmentclearance.nic.in/writereaddata/FormB/agenda/14_Oct_2022_17175124347316933229MoMDay2FR1.pdf#page=47) combines two endpoint circles at Urse and Solu. It does not measure the intervening road. [PMRDA](https://www.pmrda.gov.in/en/pune-metro-line-3/maan-hinjawadi-shivajinagar-metro-line/) supplies the Metro Line 3 milestone. Tracks are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0, excluding service ways. The same mapped alignment is used for every year. Geometry may have gaps.

Run `python -m pip install numpy scipy pillow pyproj requests`, then `python scripts/build_projects.py`. The script uses the offline classification grids and reads or downloads OpenStreetMap geometry via Overpass. A fresh download may differ from the included snapshot. The compiled catalogue includes source links, WGS84 geometry and precomputed sample counts. Distances use UTM zone 43N. Track segments are sampled at intervals up to 5 m and each 40 m cell centre inside the selected distance counts once. Multiply counts by 0.0016 to obtain km². Rare land classes are omitted from the table but included in total area. Surrounding development, seasonal differences and classification errors can affect these estimates. They cannot isolate the effect of an individual project.

### Satellite photos

At 5× zoom and above, Explore loads detailed 10 m satellite imagery for both dates. Each tile covers 10 × 10 km. The full archive includes all 160 tiles. On a hosted copy, only the visible tiles and any additional tiles needed for a report are requested. IndexedDB retains tiles when browser storage is available. The regional overview stays visible if a tile cannot load. The downloaded archive works without a network even on the first visit.

Run `python scripts/build_detail.py` with the same dependencies as the overview to reproduce the tiles. The script downloads rendered Sentinel-2 crops, projects them onto a common UTM 43N grid at 10 m spacing and encodes WebP images. It uses small JavaScript wrappers so local browsers can read each tile without a server. Update `detailVersion` in `detail.js` if you replace the imagery. The report uses the detailed images when available. The area estimates still use the original 40 m classification samples.

Contains modified Copernicus Sentinel data (2017, 2025) via [Microsoft Planetary Computer](https://planetarycomputer.microsoft.com/dataset/sentinel-2-l2a). Run `python -m pip install numpy pillow pyproj scipy requests` then `python scripts/build_photos.py` to reproduce the natural-colour layer. The primary scenes are 21 March 2017 and 24 March 2025, tile 43QCA. The script resamples rendered satellite imagery onto the map grid and encodes JPEGs. The builder assigns grey to four missing 2025 samples before JPEG compression. The rendered imagery can be coarser than the grid spacing. Colour differences can reflect atmospheric conditions and processing. Local measurements come from separate annual land classifications.

## Explore the map

Choose an area and use **+** or **−** to zoom up to 16× on Explore satellite photos and 8× on other layers. You can also pinch, or click the map and scroll the mouse wheel. Drag the enlarged map to move around. In comparison views, drag the white line or use the slider underneath to compare years at the same location. **Reset view** returns to the whole area and centres the divider.

With the map focused, use **+**, **−**, arrow keys and **Home**. The scale and labels follow the view. Changing years or layers keeps the current view. Choosing another area resets it. Zoom enlarges the existing observations. Statistics and exports still describe the selected area.

## Are Pune's tree patches becoming less connected?

Choose **Habitat connectivity**, hide the road and fire overlays, then move the divider over Mulshi. Switch to **Night lights** to inspect the same area. Both maps show 2017, 2021 and 2025. The CSV includes local landscape statistics and explicitly marked regional comparisons.

The largest connected tree patch was smaller in 2025 than in 2017 at every tested cutoff. The estimated size depends strongly on how many tree pixels qualify a cell. At the default cutoff the patch was smallest in 2021. This is a comparison of three snapshots, not evidence of continuous decline.

| Minimum tree share per 200 m cell | 2017 largest patch, km² | 2021 | 2025 |
|---|---:|---:|---:|
|32%|1,200.80|835.64|817.76|
|40%|1,096.60|385.60|656.80|
|48%|943.72|345.64|268.68|
|60%|472.96|247.88|175.44|

Each 200 m cell contains 25 sampled land labels. The default requires ten tree labels and joins cells touching at edges or corners. The map distinguishes patches of at least 25 cells (1 km²) across the full region. The table recalculates patches inside each selected rectangle. Cell area includes all land inside qualifying cells. A small gap can split a large patch. Neither tree-cell area nor the difference in largest patch size measures forest clearing. This model misses non-forest habitats and cannot distinguish plantations or prove wildlife movement.

### Rebuild the ecology comparison

Run `python -m pip install numpy scipy pillow pyproj requests`, then `python scripts/fetch_ecology.py` and `python scripts/build_ecology.py`. Cached requests can be resumed after rate limits. GBIF counts may be revised.

- [GBIF](https://www.gbif.org/) yearly counts for birds and mammals use human observations marked present without flagged geographic issues in the full study polygon. Requests use limit zero and yearly facets. No individual wildlife records or coordinates are downloaded. Changes in observer effort can dominate counts.
- Major road coverage uses year-end historical [Overpass](https://overpass-api.de/) snapshots of motorway, trunk, primary and secondary ways. © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). The derived road grids are available under ODbL in bit 2 of the first byte of each grid cell. Mapping completeness, reclassification and alignment affect counts. A road cell records an intersecting rasterized line, not road length or proof of construction.
- [NASA Terra MOD14A2](https://doi.org/10.5067/MODIS/MOD14A2.061) via ORNL DAAC. Each nominal or high-confidence 1 km fire pixel counts once per 8-day composite, assigned by centre. Repeat detections can represent the same event. Agricultural and industrial sources may contribute. These counts cannot identify forest fires or measure burned area.
- [NASA GIBS](https://earthdata.nasa.gov/gibs) VIIRS SNPP gap-filled BRDF-corrected day/night band. Median display brightness on 15 February, May, August and November, sampled at cell centres. The mean of those display values is a relative light proxy, not calibrated radiance, annual exposure or direct skyglow. Atmospheric effects and display saturation can affect comparisons.
- Three fixed pairs of points use eight-neighbour Dijkstra paths. Each cell costs 1 + 5 × non-tree fraction + 15 × built-up fraction + 20 × water fraction + 6 × road presence + brightness / 64. Each step uses the average of adjacent costs times grid distance. The weights are illustrative. Endpoints are hypothetical and independent of GBIF records. Modelled changes cannot identify which factor caused a change in actual movement.

## Terrain and urban growth

Choose **Elevation & growth**, **Slope & growth** or **Drainage & growth**. Red marks cells that switched from any non-built class to built-up between the selected years. Hide the overlay to see underlying channels. The terrain stays fixed across all comparisons. The table reports shares of newly mapped built-up area. “Both” is the intersection of the slope and distance groups.

Change the slope cutoff from 5° to 20° or compare distances of 200 and 400 m. These settings change the statistics. The distance setting also changes the blue buffer on the drainage map. These are exploratory thresholds. No regulatory or hazard classification is implied.

### Reproduce terrain

Run `python -m pip install numpy scipy pillow pyproj requests` and then `python scripts/build_terrain.py`. This downloads the N18 E073 and E074 tiles from the [Copernicus DEM public archive](https://registry.opendata.aws/copernicus-dem/) and writes terrain-data.js.

- The [GLO-30 surface model](https://doi.org/10.5270/ESA-c5d3d65) includes vegetation and structures. Bilinear sampling aligns elevations with the 40 m land-cover grid. Elevation colours use 6 m increments. Slope in degrees comes from the gradient after Gaussian smoothing with 40 m standard deviation.
- An 8 km margin surrounds the study area for routing. On an 80 m grid, a priority flood fills depressions. Water follows the steepest downhill neighbour of eight, with the flood traversal resolving flats. Each cell contributes its area downstream. The build checks that the full area reaches the grid edges.
- Modelled flow paths start at 5 km² of contributing area. Distances use 40 m cell centres relative to the rasterized paths. The network can omit minor streams or route incorrectly over reservoirs, urban drainage and cropped catchments. It represents neither surveyed riverbanks nor flood extents.
- Satellite labels cannot establish when construction occurred or whether it complied with local rules. Compare with site observations before drawing conclusions.

produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

## Heat, rainfall and greenness

Select a climate layer and drag the divider. Compare 2017, 2021 and 2025 on the map or export nine annual pre-monsoon summaries from 2017 through 2025. Switch to Land cover to inspect the finer landscape map.

In 7,615 cells with complete observations across Greater Pune and the Ghats, daytime surface temperature averaged 42.5 °C in the 2017 sample and 37.1 °C in 2025. Cells losing at least 0.05 NDVI (72 cells) cooled by 4.14 °C on average. Cells within ±0.01 NDVI (586 cells) cooled by 5.08 °C. The difference was 0.94 °C. Other cells are excluded from this group comparison. The thresholds are exploratory.

Two seasons cannot establish a climate trend. These are surface measurements, not the air temperature people experience. NDVI includes crops and responds to water, growing cycles and irrigation. Comparing groups within one rectangle does not control for weather, terrain or land use. Rainfall provides context only. Neighbouring cells share observations.

### How much of Pune is represented?

Open **Research → Pune city & hills → Data coverage**. The [coverage map](docs/images/coverage.png) shows which 1 km cells have heat, greenness and rainfall in every year from 2017 through 2025. Orange marks cells added by the broader heat filter. Grey includes gaps near the regional boundary. The period selector changes the comparison below the map. The coverage map always uses nine years.

| Pune city & hills | All cells | At least 50% built-up in 2017 | 2017 mean | 2025 mean |
|---|---:|---:|---:|---:|
| Strict (default) | 293/500 | 149/339 | 43.61 °C | 37.55 °C |
| Broader | 500/500 | 339/339 | 42.80 °C | 37.04 °C |

Strict coverage across the region is 7,615/8,000, rising to 7,871/8,000 with broader screening. In the city rectangle the strict sample misses 190 of 339 predominantly built-up cells. The warning appears when built-up coverage falls below overall coverage. These figures describe a study rectangle, not an administrative boundary.

Strict uses [MOD11A2 mandatory QA](https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MOD11A2) code 0. Broader also accepts code 1, which flags other quality. Both keep the same error and minimum observation thresholds. Broader is an exploratory check. It changes both the observations used within cells and the cells included in the table, CSV and group comparison. Neither approach fills gaps by interpolation. The land-cover view uses strict screening.

### Independent temperature check

We compared [Landsat 8 Collection 2 Level 2](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LC08_C02_T1_L2) via [Microsoft Planetary Computer](https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2) with the MODIS eight-day window containing each pass. The seven dates on path 147, row 047 were March 12 and 28 and April 13 and 29 in 2017, then March 18 and April 3 and 19 in 2025.

We used predominantly built-up cells in each filter's nine-year Pune city sample. Each valid cell and date counts once. Strict had 931 matches across 149 cells, with MODIS averaging 5.53 °C cooler and a mean absolute difference of 6.03 °C. Broader had 2,086 matches across 339 cells, averaging 5.08 °C cooler with a mean absolute difference of 5.60 °C. The samples differ, so these numbers cannot establish which filter is more accurate.

Landsat screening excludes QA_PIXEL bits 0–5, requires reported uncertainty ≤3 K and distance from cloud ≥1 km, and retains squares with at least 70% valid samples. We used 100 m thermal observations distributed on a 30 m grid. MODIS requires 12 of 16 sample locations in each matched window. The window may include other days and omit the Landsat day. Spatial resolution, timing, clouds and retrieval methods can all affect the difference. Repeated matches are correlated. No temperature correction is applied.

### Rebuild the climate layers

Run these commands from the project folder. The downloads are cached in `.observations`. The rainfall files are global, so allow several hundred MB of network traffic.

```sh
python -m pip install numpy requests pillow pyproj tifffile
python scripts/observations.py
python scripts/rain.py
python scripts/build_climate.py
python scripts/landsat_check.py
python tests/test_integrity.py
```

The final command runs offline on the bundled files with NumPy and Pillow. It checks the land grid, climate results, Landsat summary, project records and 160 detail tiles.

- NASA Terra MODIS via the [ORNL DAAC subset service](https://modis.ornl.gov/rst/api/v1/). Composites begin on days 65 through 120, with the last vegetation period extending into May. [MOD11A2](https://doi.org/10.5067/MODIS/MOD11A2.061) daytime surface temperatures use at least three of seven 8-day values with good mandatory QA and indicated error ≤2 K. [MOD13Q1](https://doi.org/10.5067/MODIS/MOD13Q1.061) uses at least two of four 16-day NDVI values with good or marginal reliability. Retaining marginal values improves 2021 coverage but adds uncertainty.
- [CHIRPS v2](https://data.chc.ucsb.edu/products/CHIRPS/v2.0/global_monthly/tifs/) March and April totals at 0.05° from the Climate Hazards Center. Repeated values on the 1 km grid retain their original roughly 5 km resolution.
- Each 1 km UTM cell samples 16 subcell centres. At least 12 must have data. Grey cells include quality gaps and corners outside the MODIS subset. The table and group comparison use only cells valid for all layers in every year. Maps show every available observation in each selected year. CSV values carry extra digits for reproducibility.

## Explore land cover

1. Select Mulshi & Tamhini and drag the divider across the reservoir.
2. Switch to Hinjawadi & Baner and choose **New built-up**. Colours represent the earlier land cover at locations later classified as built-up.
3. Compare both shorter intervals and export each table as CSV. The divider affects only the visual comparison.

## Reading the evidence

Across the 8,000 km² study rectangle, about 536.5 km² switched into the built-up class from 2017 to 2025. About 32.2 km² went the other way, leaving a net gain of 504.3 km². Of the area switching into built-up, about 411.7 km² came from the crops class and 17.0 km² from trees.

These are changes in predicted labels. Tree cover includes planted trees. Seasonal water and crops, mixed pixels and classification errors can produce apparent changes. Investigate individual sites with season-matched imagery and field observations before drawing conclusions about construction, forest clearing or habitat loss. The study rectangle extends beyond Pune city. Subregions overlap, so their areas cannot be added.

## Reproduce the data

Run `python -m pip install numpy pillow requests` and then `python scripts/fetch.py` with internet access. This regenerates data.js from the image service. The provider may revise historical maps. The bundled data preserves the version used for the preview.

- The upstream deep learning model classifies annual Sentinel-2 observations. This project uses its published predictions and implements geographic comparisons locally. No local model training is required.
- The request selects July 1 within each annual layer, with rendering disabled. The 10 m source is sampled by nearest neighbour onto a 2500 × 2000 grid in UTM zone 43N (EPSG 32643), from (305000, 2008000) to (405000, 2088000) metres.
- Each sample represents 0.0016 km². This approximation can miss narrow streams and small patches. Source labels 1, 2, 5, 7 and 11 represent water, trees, crops, built-up and rangeland. Other combines the remaining classes including bare ground and flooded vegetation.
- Each zone in atlas.js gives the west edge, north edge and width in kilometres. Height is 80% of width. Place names are approximate orientation aids.
- Optional browser smoke test with Node 22+ and a local Chromium debugging session on port 9336 runs via `node tests/test.mjs` and writes images to `.test-output/`. Use `node tests/test.mjs --update-screenshots` to refresh the images in `docs/images/`.

## Attribution

[Sentinel-2 10 m Land Cover](https://ic.imagery1.arcgis.com/arcgis/rest/services/Sentinel2_10m_LandCover/ImageServer) by Impact Observatory, Microsoft and Esri, derived from ESA Sentinel-2 imagery. [Dataset and licence](https://registry.opendata.aws/io-lulc/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adaptations include cropping, reprojection, resampling, grouping, recolouring and change analysis.
