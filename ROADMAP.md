# Earth Detective · Seven stages from easy to hard

**Next up — Stage 1.** Start with one useful comparison, Hinjawadi and Wakad. Work through the stages in order. After each stage, record the test results, review the local demo together and decide whether to continue. Keep changes local until publication is requested.

The local application already includes 27 searchable places, three land-cover years (2017, 2021, 2025), two satellite photo dates, nine years of seasonal climate summaries and 22 project records including Metro Lines 1–3. The projects and metro updates are local. Preserve them during the work below.

## 0. Scientific accuracy and data quality · Completed locally

Added a nine-year coverage map, built-up coverage warnings, strict and broader heat comparisons, CSV coverage fields and a seven-scene Landsat check. The README explains the observed sensor differences and the limits of city estimates. Corrected the expansion records for Mont Vert Grande and Parvatara.

Five offline checks passed. Browser checks covered 210 map combinations, 66 project and radius combinations, quality switching, CSV output and mobile interactions.

## 1. Compare two places · Easy

**Question** — How did land use change around Hinjawadi compared with Wakad?

- [ ] Extract the existing 5 × 5 km calculation from `selectSquare` into a reusable function. Keep the same grid rounding and edge rules.
- [ ] Add two place selectors in Explore. Start with Hinjawadi and Wakad, then enable the full place list. Reject duplicate selections.
- [ ] Show 2017 and 2025 areas and changes in km² for trees, crops, water and built-up land. Show 2021 as an intermediate observation. Label each square as an approximate study area and flag overlaps.
- [ ] Add a side-by-side report and CSV export. Use the existing English, Marathi and Hindi controls.

**Done when** each place agrees with its individual report, swapping the places preserves the figures, and independent pixel counts confirm the results. The unrounded total across all land classes must equal 25 km² per square. Test the comparison on a phone.

## 2. Guided homepage · Easy

**Question** — Can someone new find an interesting change without knowing GIS terminology?

- [ ] Keep search prominent. Add guided entries for comparing places, exploring a reservoir and investigating a nearby project.
- [ ] Open each story at the relevant map location with a short explanation, date range and source. Give visitors a clear way back.

**Done when** a first-time visitor can find their area, compare two places and explain the yellow square without coaching. Record feedback from a small usability test.

## 3. Neighbourhood rankings · Moderate

**Question** — Which of the sampled areas changed most on a chosen measure?

- [ ] Reuse Stage 1 calculations. Separate urban neighbourhoods from lakes, hills and tourist landmarks.
- [ ] Rank by built-up growth, tree-cover change or water-area change. Show starting values, dates, units, ties and sample size. Avoid a single environmental score.
- [ ] Link each row to its map and comparison. Only include heat or greenness once comparable local coverage has been checked.

**Done when** every row matches its source calculation, missing values stay out of rankings and the page names the places included. Nearby squares may overlap.

## 4. Satellite time machine · Moderate

**Question** — Was the change gradual, temporary or concentrated in one period?

- [ ] Start with the three available land-cover years. Add play, pause and year selection while preserving the map position.
- [ ] Pilot annual satellite imagery for Hinjawadi using comparable seasons and cloud screening. Display exact capture dates, gaps and imagery credits.
- [ ] Measure storage and load time before expanding to the whole region. Keep the current offline views available.

**Done when** the timeline shows only real observations, clearly distinguishes photos from annual classifications and remains usable with missing imagery or slow connections.

## 5. Automatic change detection · Advanced

**Question** — Which newly built-up areas, tree losses or water changes deserve a closer look?

- [ ] Group neighbouring changed pixels into candidate sites. Compare equivalent seasons and use repeated observations to check persistence where possible.
- [ ] Show before-and-after evidence, estimated area, nearby project milestones and review status. Treat proximity as context.
- [ ] Review a sample of detections and unchanged sites. Publish false positives, missed changes and examples of seasonal effects.

**Done when** a reviewer can reproduce each highlighted change and the app separates unreviewed candidates from verified observations.

## 6. AI environmental investigator · Advanced

**Question** — Can visitors ask a question and check where the answer came from?

- [ ] Begin with supported queries about places, dates, rankings and projects. Use tested calculations for all numerical answers.
- [ ] Link each answer to the relevant map, dates and sources. Explain missing evidence and avoid unsupported claims about causes.
- [ ] Test a local or precomputed approach first. Evaluate cost and privacy before introducing a hosted model. Keep credentials out of browser code.

**Done when** a fixed multilingual test set matches the underlying data and unsupported questions receive an honest explanation.

## 7. Pune 2035 scenarios · Research

**Question** — How could different development and conservation choices affect the landscape?

- [ ] Assess whether the historical record is sufficient. Use only inputs available before the prediction date. Hold back 2025 and geographically separate test areas.
- [ ] Compare a simple growth baseline against a model trained on earlier changes. Evaluate new built-up areas, location errors and uncertainty.
- [ ] If validation supports it, compare continued growth, transit-focused development and conservation scenarios. Make each assumption visible.

**Done when** the backtest is reproducible and limitations are published. If evidence is weak, deliver the validation findings and keep projections experimental.

## Checklist for every stage

- [ ] Verify calculations and sources, then test desktop, mobile and offline behaviour.
- [ ] Run the existing browser regression suite in `tests/test.mjs` and add coverage for the new feature.
- [ ] Update the README and capture a short demo or screenshot.
- [ ] Record what worked, what remains uncertain and the next task.

**Later expansion** — Once the methods work reliably in Pune, separate city-specific configuration and test one additional city before expanding further.
