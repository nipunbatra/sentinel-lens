# Sentinel Lens

[**Kochi multi-date study**](https://nipunbatra.github.io/sentinel-lens/?lab=tanks) · [**Linked case presentation**](https://nipunbatra.github.io/sentinel-lens/talk/) · [Study design and results](STUDY.md)

The tank study runs one-, four- and eight-image Satlas networks and an eight-image HighResNet on a fixed stack of eight Sentinel-2 Level-1C images. Choose **Kilns & APERTURE sites** under Study sites to open one of 14 additional pinned Level-2A examples. Each link preserves the selected acquisition on first load. Refresh opts into the live catalog.

[All six models in Kochi](https://nipunbatra.github.io/sentinel-lens/?example=tanks&grid=1) · [World Imagery, Sentinel-2 and OpenSR in Bengaluru](https://nipunbatra.github.io/sentinel-lens/?lat=12.97194&lon=77.59369&model=opensr&imagery=world&grid=three) · [Compare open imagery in Kochi](https://nipunbatra.github.io/sentinel-lens/?example=tanks&imagery=open&model=opensr) · [Pick a patch on the map](https://nipunbatra.github.io/sentinel-lens/?map=1) · [Compare RGB models in Bengaluru](https://nipunbatra.github.io/sentinel-lens/?lat=12.97194&lon=77.59369&model=srnet&against=quick) · [Open the explorer](https://nipunbatra.github.io/sentinel-lens/) · [Kochi storage tanks](https://nipunbatra.github.io/sentinel-lens/?example=tanks) · [Kuttanad field boundaries](https://nipunbatra.github.io/sentinel-lens/?example=fields)

Compare 10 m Sentinel-2 pixels with a 4× model prediction over a patch you select or one of eight study sites in India. The browser reads the imagery and runs inference locally. GitHub Pages serves static files from the root of the `gh-pages` branch. There is no custom Actions workflow, server, API key, scheduled job or remote inference service.

## Pick a patch

Open **Pick on map**. World Imagery opens by default. Switch to **Streets** to read labels, or use the bookmark menu for the eight study sites. Enter a place name, press Search and choose a match, or paste decimal latitude and longitude such as `-33.8688, 151.2093`. Click to recenter or drag the map under the frame. Use the globe to zoom out and **Fit patch** to return to the selection. Pick a model and choose **Run on patch**.

The projected frame stays **2.88 × 1.92 km** as you zoom. The center snaps to the nearest 20 m UTM grid point to align the visible bands and scene classification. Coordinates in the URL are the requested center. The URL also preserves the model pair. Reopening a link searches for a recent acquisition, so record the item ID in Notes to identify an exact pass.

The picker looks for live data. When the snapped pixel grid matches a study site exactly, the app also offers its saved acquisitions. Other locations have no saved substitute. The selector accepts centers from 80° S to below 84° N. The usable area depends on Sentinel coverage and on finding one complete acquisition in the selected UTM zone. Open water, tile edges, high latitudes, clouds, or slow S3 reads can leave a patch without an automatic result. Try a specific date or move the frame. Percentages in the date menu describe the **whole tile**. The percentage below an opened image describes the **patch**.

The picker sends the map center and zoom level to the World Imagery embed. Streets uses [OpenStreetMap](https://www.openstreetmap.org/copyright) tiles for navigation only. Place names are sent to [Open-Meteo / GeoNames](https://open-meteo.com/en/docs/geocoding-api) on explicit search. Decimal coordinate searches are parsed locally. Map tile requests, Earth Search queries and S3 reads reveal the viewed area to those providers. Model inputs and feature notes stay on the device.

## Synchronized comparison

**Run on patch** opens **Three-up**. You can also choose **Grid** on an existing comparison to open **All models**. Drag any pane, zoom at the cursor with the scroll wheel, double-click, or pinch. The crosshair follows the same screen position across panes. With a pane focused, use the arrow keys, plus, minus and 0. **Fit whole patch** includes all four corners. The map button opens the picker at the current viewing center.

- **Three-up** shows the independent reference, the 10 m Sentinel input and a selectable prediction. Use the menus to change reference, acquisition or model.
- **All models** adds the other five networks. Enable **Bicubic** for a ninth pane. Select a model heading to inspect it in Three-up. The worker queues predictions, reuses recent results and shares the near-infrared band between satellite models. Selecting another pass retains the current comparison until the new image arrives, then clears the previous outputs together.
- **Find differences** visits up to five places where the six models disagree on detail. For each model, the app subtracts the mean display luminance of each 4 × 4 output block. It sums the across-model squared deviations of the residuals over 160 m squares and selects high-scoring centers at least 320 m apart. This excludes the bicubic control and all references. Differences can reflect sharpening, texture, noise or color processing. Shared errors can escape this check. The result cannot rank model accuracy.
- **Swipe** overlays two layers. Choose reference versus prediction, Sentinel versus prediction, or reference versus Sentinel. Drag the handle or focus it and use the arrow keys. Pan on either side. The reference has its own acquisition date. Attributed map content can take a moment to refresh after a gesture.

Links preserve the layout, site, selected model and public reference choice. A custom XYZ URL, the current pan and zoom, and the live date selection are local to the session. Use [Kochi](https://nipunbatra.github.io/sentinel-lens/?example=tanks&grid=1) and [Kuttanad](https://nipunbatra.github.io/sentinel-lens/?example=fields&grid=1) for repeatable comparisons with the 2018 pair.

## Try a comparison

1. Pick a location. For a study site, the viewer opens a saved snapshot while it checks Earth Search. **Live S3** means the browser has read a Sentinel acquisition from the public collection. Look at **Acquired** for its date. Clouds and catalog delays can leave a location without a recent usable pass.
2. Drag the divider. Select Blend for an opacity slider or Difference for absolute display RGB differences at 6× gain. Zoom, then drag to pan. Double-click to zoom and use the target icon to reset. Both layers use the same projected extent.
3. Select the right layer to change the main model. Select the left layer to compare against Sentinel-2 or another model on the very same acquisition. Both choices follow the date slider. Choosing the left model on the right swaps the two. The PNG download contains the entire 1152 × 768 right-hand prediction without labels, map controls or a geotransform.
4. Use the date picker, arrow buttons or time slider. The stops are acquisitions with equal spacing, so the time between adjacent stops varies. A saved date can be years away from the next stop.
5. In Kochi or Kuttanad, select **Compare 2018 reference**. Sentinel-2B passed on 3 February and the independent imagery was acquired on 1 February. Moving the timeline changes the model input and keeps the reference fixed. The guided links open these saved pairs directly.

## Independent high-resolution imagery

Choose **High-res imagery** below the time slider, or use the upper-left layer menu to open a specific source. A divider compares independent imagery on the left with the model on the right. Switch to Blend to inspect registration. Click to recenter, drag to pan, or use the zoom controls. Zooming out past the prediction boundary shows the surrounding reference map. Close the dialog to change the Sentinel date.

- **World Imagery** uses an [Esri UK Education public web map](https://www.arcgis.com/home/item.html?id=bc5d31b3d98340b29ef1402592cdb8df) through the [official ArcGIS embedded map component](https://developers.arcgis.com/javascript/latest/references/embeddable-components/). [Esri explains embedding publicly shared maps](https://www.esri.com/arcgis-blog/products/arcgis-online/mapping/embed-web-maps). This is a hosted visual comparison. The sandboxed map renders the provider attribution. The app sends the display center and scale, and never reads the map pixels, stores its tiles offline, includes them in exports or uses them for inference. Coverage, survey dates, provider and actual detail vary. [Try Bengaluru](https://nipunbatra.github.io/sentinel-lens/?lat=12.97194&lon=77.59369&imagery=world&model=quick).
- **OpenAerialMap** draws the [open XYZ mosaic](https://docs.imagery.hotosm.org/usage/using-imagery/) directly, credited to © Open Imagery Network contributors, CC BY 4.0. Coverage is local and can include aerial surveys. Blank or checkerboard areas mean no imagery was returned. The viewer requests only visible tiles at zoom 14 or higher. [Try Kuttanad](https://nipunbatra.github.io/sentinel-lens/?example=fields&imagery=open&model=quick).
- **Custom XYZ** accepts an HTTPS Web Mercator template containing `{z}`, `{x}` and `{y}` and a credit line. The endpoint must allow browser CORS requests and display under the provider’s terms. Use standard XYZ numbering with a top-left origin. The URL stays in the current dialog and browser requests. It is excluded from notes and share links. Avoid private credentials.

The model image is placed using the exact snapped UTM center, projected east and south axes and a local affine approximation to Web Mercator. The registration tests compare this transform against independent PROJ coordinates. Geolocation error, parallax and scene changes can still cause differences. A basemap can mix providers and capture dates, and can be aerial or satellite imagery. It is unsuitable as a pixel-level benchmark. The labeled 2018 comparisons remain available separately.

## Models

| Model | Input | What it does |
| --- | --- | --- |
| [QuickSRNet Small](https://github.com/quic/aimet-model-zoo/tree/develop/aimet_zoo_torch/quicksrnet) | Display RGB | Small general-image CNN. The 132 KiB ONNX download makes it a useful first choice for phones. |
| [SRNet](https://huggingface.co/InfinitodeLTD/SRNet-x4-Upscaler) | Display RGB | General-image residual network trained on bicubic degradations. Adds a learned correction to bicubic interpolation. |
| [Real-ESRGAN general-x4v3](https://github.com/xinntao/Real-ESRGAN) | Display RGB | General-image restoration model. Check for invented texture or merged objects. |
| [Real-ESRGAN x4+](https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.1.0) | Display RGB | Larger 23-block RRDB network for general photographs. It can generate plausible but false features. |
| [OpenSR GAN, SEN2-SR v1](https://huggingface.co/simon-donike/SR-GAN/blob/b31d2728952cfaa022bd1df92d82a54c23cf4f8f/models/sen2-sr/v1/README.md) | RGB + near-infrared reflectance | EMA generator trained with US Sentinel-2/NAIP pairs, followed by block-mean back-projection. Performance on Indian scenes remains unverified. |
| [SEN2SR Lite](https://github.com/ESAOpenSR/SEN2SR) | RGB + near-infrared reflectance | Sentinel-specific CNN with a frequency constraint. Requires a fourth band on live images. |
| Bicubic | Display RGB | Non-neural control with no model download. |

All output layers have the same grid. Comparing either four-band network with the RGB models changes both the network and its inputs. A disagreement identifies a useful place to inspect, without establishing which prediction is correct.

### Larger model costs

Both new networks have about 34 MB of weights each. The Vite build splits gzip-compressed inference files into 512 KiB parts. The browser fetches up to six at once, retries interrupted transfers and caches the assembled models when possible. Only one of the two large sessions is kept in worker memory. Use WebGPU where possible. In one test on the development Mac, running six tiles took about half a second per model with WebGPU and roughly 70 seconds with single-threaded WASM. This excludes startup and network time. Actual latency depends on the browser and hardware. The faster networks remain available for comparison.

The two large networks use six overlapping 128 × 128 inputs. Each keeps a 96 × 96 core with at least 16 pixels of context at internal seams. Tiling can affect edge detail. We store convolution weights in float16 and cast to float32 at runtime. In OpenSR GAN we add the low-resolution residual to every corresponding 4 × 4 output block, matching the model’s zero-blur unit-relaxation back-projection before display clipping. This preserves measured means but cannot validate individual details.

## What to look for

In Kochi, drag across the bright circular tanks. In the RGB prediction, multiple tanks appear as joined rectangular areas. In Kuttanad, compare the large canal with the thin dividers between rice plots. The layout of individual plots is much harder to recover. These examples suggest objects to annotate. They cannot establish performance by category across India.

The output has **2.5 m grid spacing**. A model can generate plausible details that the sensor could not resolve. Differences also reflect acquisition time, registration, viewing geometry, water level and color processing. Use the independently acquired views as visual references. Do not interpret the difference display as a measured error rate.

**Flag a feature** records a point, object category, observation and optional note. Notes stay in this browser's local storage. Use **Notes → Export JSON** to keep them. Each record includes the Sentinel item, acquisition date, site, model, reference date if used, UTM EPSG code and approximate easting and northing in metres. These entries are review hypotheses. Quantitative evaluation would require independent labels, registration checks, a sampling plan and held-out sites.

## How it works

- The browser requests up to 60 recent [Earth Search](https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a) items. It selects the site's UTM zone, rejects partial tiles, selects the least cloudy qualifying tile per day and prioritizes tiles with at most 40% tile cloud. Map patches also retain cloudier tiles and use the least cloudy of them to fill any remaining automatic attempts. It checks local cloud and shadow using the 20 m scene classification layer. Automatic loading tries up to six dates at least as recent as the startup snapshot with at most 2% flagged pixels. Manual selection allows clouds. Study sites omit tiles with more than 40% cloud from the live timeline.
- [GeoTIFF.js](https://geotiffjs.github.io/) reads small byte ranges from S3. A crop covers 2.88 × 1.92 km on a 288 × 192 grid. Red, green and blue use the STAC reflectance scale and offset, clipped to [0, 1]. B08 is requested for live SEN2SR Lite and OpenSR GAN inference only. The fixed display curve is `clip((reflectance − 0.018) / 0.263, 0, 1)^0.76`. The viewer displays input pixels with nearest-neighbor scaling.
- [ONNX Runtime Web](https://onnxruntime.ai/docs/get-started/with-javascript/web.html) runs in a worker. The app prefers the WebGPU execution provider and can fall back to single-threaded WebAssembly. Individual operators may run on CPU. Use [WASM mode](https://nipunbatra.github.io/sentinel-lens/?engine=wasm) to force the CPU path. Runtime files and the chosen model are cached with the browser Cache API when available. Clearing site data or storage eviction requires a fresh download.
- Real-ESRGAN general-x4v3 takes three channels of display RGB. SEN2SR Lite takes four bands of reflectance. Its fused CNN runs in ONNX, followed by a separable 25-tap spatial approximation of the released frequency constraint on the three displayed bands. Edge samples are clamped, so results can differ near the border. Bicubic uses Catmull–Rom interpolation of display RGB.
- [The scene manifest](public/scenes/index.json) pins projected coordinates, dates, item IDs and local cloud percentages. Each binary snapshot stores four planar little-endian uint16 bands in RGBN order, scaled by 10,000. Snapshots allow a comparison while a live acquisition is loading or if the catalog is unavailable. The app runs the models locally. The presentation separately includes screenshots of the results.

## Run locally

Use Node.js 24 or 26 with npm. No Python installation is needed to run the app.

```sh
git clone https://github.com/nipunbatra/sentinel-lens.git
cd sentinel-lens
npm ci
npm test
npm run dev
```

For the production build, run `npm run build` and then `npm run preview`. Use localhost or HTTPS for WebGPU. Serve the contents of `dist/` including `.nojekyll` at the root of the Pages branch. The relative asset URLs also work under a project subpath.

### Linked presentation

Open [Where did the tanks go?](https://nipunbatra.github.io/sentinel-lens/talk/) and use the arrow keys to move between slides. The [final slide](https://nipunbatra.github.io/sentinel-lens/talk/#20) links to the 14 archived scenes. The [editable Marp source](public/talk/deck.md) references 44 screenshots captured from the app. It uses local Geist fonts. Rebuild from the repository root with Node and a supported Chromium installation.

```sh
npx --yes @marp-team/marp-cli@4.5.1 public/talk/deck.md --html --allow-local-files -o public/talk/index.html
npx --yes @marp-team/marp-cli@4.5.1 public/talk/deck.md --html --allow-local-files --pdf -o Sentinel-Lens.pdf
```

See [STUDY.md](STUDY.md) for the scene sources, model licences, noncommercial kiln terms and methods. The linked presentation uses comparison screenshots and the papers’ reported results in separate sections.

### Optional reproduction

Run `node pipeline/restore.mjs` from the repository root to restore missing pinned Sentinel binaries from the exact STAC items. For re-exporting the models or restoring missing reference views, use Python 3.12 and an isolated environment.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r pipeline/requirements.txt
.venv/bin/python pipeline/export.py .venv/checkpoints
.venv/bin/python pipeline/rrdb.py .venv/checkpoints
.venv/bin/python pipeline/reference.py
```

The exporter checks source hashes and compares each converted fixed-size graph to PyTorch. SRNet uses its published ONNX graph directly after a shape and finiteness check. The reference script only creates missing views. It reads open GeoTIFFs, reprojects them to each site's grid and saves WebP crops.

## Data and credits

- Contains modified Copernicus Sentinel data (2017, 2018, 2023, 2024, 2026 and the acquisition years shown for live reads). [Sentinel-2 Cloud-Optimized GeoTIFFs on AWS](https://registry.opendata.aws/sentinel-2-l2a-cogs/) were accessed on 24 December 2026 through Element 84 Earth Search for the packaged samples.
- © DigitalGlobe Open Data / Open Imagery Network contributors, via [OpenAerialMap](https://openaerialmap.org/). [Kochi source](https://oin-hotosm-temp.s3.amazonaws.com/5b77874a617525f2885dac82/0/5b77874a617525196c5dac83_meta.json) and [Kuttanad source](https://oin-hotosm-temp.s3.amazonaws.com/5b777b2f61752568525dac7e/0/5b777b2f617525e29a5dac7f_meta.json) are listed as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The 1 February 2018 imagery was cropped, reprojected from its approximately 0.5 m source to 1 m pixels and compressed.
- Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) for deployments. [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api) uses [GeoNames](https://www.geonames.org/). This research demo uses the free non-commercial service.
- [QuickSRNet Small ×4](https://github.com/quic/aimet-model-zoo/blob/1bd2bf5b17cdda9251437c444009b29e1a25054b/aimet_zoo_torch/quicksrnet/model/model_cards/quicksrnet_small_4x_w8a8.json) by Qualcomm Innovation Center, pre-optimization float weights converted to ONNX. [BSD-3-Clause notice](public/models/QuickSRNet-LICENSE.txt).
- [SRNet ×4](https://huggingface.co/InfinitodeLTD/SRNet-x4-Upscaler/tree/2422fa392a70623b0550a1dbf4fc38fb0135eb1b) by Infinitode LTD. [MIT notice](public/models/SRNet-LICENSE.txt).
- [OpenSR SEN2-SR v1](https://huggingface.co/simon-donike/SR-GAN/tree/b31d2728952cfaa022bd1df92d82a54c23cf4f8f/models/sen2-sr/v1) by Simon Donike and ESAOpenSR contributors. [MIT notice](public/models/OpenSR-LICENSE.txt). [Architecture and measurement consistency](https://github.com/ESAOpenSR/SRGAN/tree/ee197d911eea339b09ee3d97fffc667a59f854bf).
- [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN/releases/tag/v0.2.5.0) by Xintao Wang and collaborators, general-x4v3 and x4plus weights converted to ONNX. [BSD-3-Clause notice](public/models/Real-ESRGAN-LICENSE.txt).
- [ESA OpenSR SEN2SR](https://github.com/ESAOpenSR/SEN2SR) and [tacofoundation/SEN2SR](https://huggingface.co/tacofoundation/SEN2SR/tree/469e9b3a049f9320ba66b3a39b9655dbd31480b3/SEN2SRLite/NonReference_RGBN_x4) RGBN ×4 Lite model, [CC0](public/models/SEN2SR-CC0.txt). Converted to ONNX with the filtering adaptation described above.
- [ONNX Runtime notice](public/models/ONNX-Runtime-LICENSE.txt) and [front-end dependency licenses](https://nipunbatra.github.io/sentinel-lens/third-party.md).
