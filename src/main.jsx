import React, { useState, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Info,
  GithubLogo,
  ArrowUpRight,
  ArrowClockwise,
  CaretLeft,
  CaretRight,
  CaretDown,
  CalendarDots,
  Cloud,
  Check,
  Flag,
  MapPin,
  Columns,
  GridFour,
  CircleHalf,
  Subtract,
  DownloadSimple,
  MapTrifold,
  ImageSquare,
  Notebook,
  X,
  Crosshair,
} from '@phosphor-icons/react'
import { usePredictions, useScene } from './useScene'
import { itemUrl, hasReference, referenceDate } from './imagery'
import Viewer, { raster } from './Viewer'
import { W, H, S } from './pixels'
import ModelPicker, { names } from './ModelPicker'
import { makePatch, parsePoint, coordinates } from './geo'
import cases from './cases.json'
import './style.css'

const ModelGrid = React.lazy(() => import('./ModelGrid'))
const PatchMap = React.lazy(() => import('./PatchMap'))
const params = new URLSearchParams(location.search)
const center = parsePoint([params.get('lat'), params.get('lon')].join(','))
const initialPatch = center && makePatch(center.lat, center.lon)

const examples = {
  kochi: {
    id: 'tanks',
    name: 'Inspect tanks',
    x: 0.557,
    y: 0.49,
    z: 3.8,
    caption:
      'In the 2018 pair, several round tanks appear as a joined bright patch in Real-ESRGAN. Compare their outlines with SEN2SR Lite.',
  },
  kuttanad: {
    id: 'fields',
    name: 'Inspect fields',
    x: 0.68,
    y: 0.48,
    z: 2.6,
    caption:
      'The large canal is visible in both 2018 images. Check which narrow field divisions are missing from the prediction.',
  },
}
const preset = params.get('example')
const repo = 'https://github.com/nipunbatra/sentinel-lens'

const day = (d, format = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { ...format, timeZone: 'UTC' })
const modes = [
  ['split', 'Split', Columns],
  ['blend', 'Blend', CircleHalf],
  ['difference', 'Difference', Subtract],
]
const readNotes = () => {
  try {
    return JSON.parse(localStorage.getItem('sentinel-notes')) || []
  } catch {
    return []
  }
}
function download(url, name) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
}
function exportNotes(notes) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(notes, null, 2)], { type: 'application/json' }),
  )
  download(url, 'sentinel-lens-observations.json')
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function Dialog({ close, title, children }) {
  const el = useRef()
  useEffect(() => {
    el.current.showModal()
  }, [])
  return (
    <dialog
      ref={el}
      onCancel={close}
      onClick={(e) => {
        if (e.target === el.current) close()
      }}
      aria-label={title}
    >
      <div>
        <div className="flex items-center justify-between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Method({ close }) {
  return (
    <Dialog close={close} title="How it works">
      <h3>1. Find an acquisition</h3>
      <p>
        Choose Pick on map and search for a place or paste decimal latitude and longitude. The frame
        snaps to a 2.88 × 1.92 km patch. Study sites also include a saved scene. Your browser checks{' '}
        <a
          href="https://earth-search.aws.element84.com/v1/collections/sentinel-2-c1-l2a"
          target="_blank"
          rel="noreferrer"
        >
          Earth Search
        </a>{' '}
        for recent Sentinel-2 L2A passes. It reads only the relevant tiles from public Amazon S3
        files. “Live S3” describes the source. The displayed date is when the satellite passed
        overhead.
      </p>
      <p>
        The timeline places available captures at equal intervals. We check up to 60 catalog items,
        keep one tile per day and try up to six recent dates for ≤2% cloud or shadow in the crop.
        Map patches also list cloudier tiles for manual selection. An acquisition must cover the
        entire patch in one tile. Manual selections may be cloudy. Saved dates extend the timeline.
      </p>
      <h3>2. Run a model on this device</h3>
      <p>
        <a href="https://github.com/xinntao/Real-ESRGAN" target="_blank" rel="noreferrer">
          Real-ESRGAN
        </a>{' '}
        uses the displayed RGB image. So do{' '}
        <a
          href="https://github.com/quic/aimet-model-zoo/tree/develop/aimet_zoo_torch/quicksrnet"
          target="_blank"
          rel="noreferrer"
        >
          QuickSRNet Small
        </a>{' '}
        and{' '}
        <a
          href="https://huggingface.co/InfinitodeLTD/SRNet-x4-Upscaler"
          target="_blank"
          rel="noreferrer"
        >
          SRNet
        </a>
        . Real-ESRGAN x4+ is a larger RGB alternative. All four are general-image models. QuickSRNet
        has the smallest download. SRNet predicts a correction to bicubic interpolation. Each can
        invent texture.{' '}
        <a href="https://github.com/ESAOpenSR/SEN2SR" target="_blank" rel="noreferrer">
          SEN2SR Lite
        </a>{' '}
        uses red, green, blue and near-infrared reflectance with a spatial approximation of its
        frequency constraint.{' '}
        <a
          href="https://huggingface.co/simon-donike/SR-GAN/tree/main/models/sen2-sr/v1"
          target="_blank"
          rel="noreferrer"
        >
          OpenSR GAN
        </a>{' '}
        uses the same four bands and matches each output block’s mean to the source reflectance.
        Both GANs with 34 MB downloads benefit from WebGPU. They can take over a minute on CPU.
        Bicubic is a non-neural baseline.
      </p>
      <p>
        Model files are downloaded on first use. Inference runs in a browser worker using WebGPU or
        WebAssembly. The 4× output has 2.5 m grid spacing. Fine detail is predicted, not
        independently measured.
      </p>
      <h3>3. Inspect a feature</h3>
      <p>
        The top-left menu switches between the original Sentinel pixels and a second model on the
        same date. Use the top-right menu to change the main model. Drag the divider, blend the two
        layers or show absolute RGB differences at 6× brightness. Zoom in, then drag to pan. A
        difference can be a registration shift, a change over time or a model artifact.
      </p>
      <p>
        Compare opens the high-resolution reference, Sentinel-2 and your model together. Swipe keeps
        the third image alongside the divider. All models shows six predictions. Drag or zoom any
        pane to move them all. Choose a new date to replace the Sentinel image and all predictions
        together. The reference keeps its own acquisition date.
      </p>
      <p>
        Find differences visits up to five 160 m squares where the six predictions disagree most on
        detail within a Sentinel pixel. These are places to inspect. Agreement and sharpness cannot
        establish accuracy.
      </p>
      <p>
        Use the high-resolution source menu above the reference image. Esri World Imagery displays a
        publicly shared map. OpenAerialMap offers open XYZ tiles with uneven coverage. You can also
        supply an authorized XYZ service. Each mosaic can combine satellite and aerial images taken
        on different dates. These views are for visual inspection only. They are excluded from model
        inputs and PNG exports.
      </p>
      <p>
        Kochi and Kuttanad include{' '}
        <a href={repo + '#data-and-credits'} target="_blank" rel="noreferrer">
          DigitalGlobe Open Data
        </a>{' '}
        from 1 February 2018 via OpenAerialMap (© OIN contributors, CC BY 4.0). The ~0.5 m imagery
        is reprojected to a 1 m display grid. Reference mode selects a Sentinel pass from 3 February
        2018. You can change dates while keeping this reference fixed.
      </p>
      <p>
        Flag a point to record a possible error. Notes stay in this browser and can be exported for
        review. They are observations, not verified labels.
      </p>
      <small>
        Contains modified Copernicus Sentinel data.{' '}
        <a href={repo} target="_blank" rel="noreferrer">
          Sources and reproducibility ↗
        </a>
      </small>
    </Dialog>
  )
}
function Timeline({ dates, frame, select, pending, refresh }) {
  const at = Math.max(
    0,
    dates.findIndex((d) => d.date === frame?.date),
  )
  const [preview, move] = useState(null)
  const [wanted, want] = useState(null)
  const index = preview ?? wanted ?? at
  useEffect(() => {
    if (!pending) want(null)
  }, [pending, frame])
  function go(i) {
    move(null)
    if (!dates[i]) return
    want(i)
    select(dates[i])
  }
  const pct = (100 * index) / Math.max(dates.length - 1, 1)
  return (
    <div className="timeline">
      <div className="calendar">
        <CalendarDots size={21} />
        <div>
          <div className="small">Acquired</div>
          <strong>
            {frame
              ? day(frame.date)
              : dates.length
                ? 'Select date'
                : pending
                  ? 'Loading…'
                  : 'No dates'}
          </strong>
        </div>
        <CaretDown size={14} />
        <select
          aria-label="Acquisition date"
          disabled={!dates.length}
          value={frame || wanted !== null ? dates[index]?.date || '' : ''}
          onChange={(e) => go(dates.findIndex((d) => d.date === e.target.value))}
        >
          {!frame && (
            <option disabled value="">
              Select a date
            </option>
          )}
          {dates.map((d) => (
            <option key={d.item} value={d.date}>
              {day(d.date)} ·{' '}
              {d.assets ? 'S3 · ' + Math.round(d.tileCloud) + '% tile cloud' : 'Snapshot'}
            </option>
          ))}
        </select>
      </div>
      {dates.length === 1 ? (
        <div className="single-date">One acquisition · Refresh for more dates</div>
      ) : (
        <div className="track-wrap">
          <button
            className="icon"
            aria-label="Previous acquisition"
            disabled={!index}
            onClick={() => go(index - 1)}
          >
            <CaretLeft />
          </button>
          <div className="track" style={{ '--progress': pct + '%' }}>
            <div className="rail">
              <div />
              {dates.map((d, i) => (
                <i key={d.item} className={i <= index ? 'passed' : ''} />
              ))}
            </div>
            <input
              aria-label="Time slider"
              type="range"
              min="0"
              max={Math.max(dates.length - 1, 0)}
              value={index}
              aria-valuetext={dates[index]?.date}
              disabled={dates.length < 2}
              onChange={(e) => move(+e.target.value)}
              onPointerUp={(e) => go(+e.currentTarget.value)}
              onPointerCancel={() => move(null)}
              onKeyUp={(e) => {
                if (preview !== null) go(+e.currentTarget.value)
              }}
              onBlur={() => move(null)}
            />
            {dates.length > 0 && (
              <>
                <span>{day(dates[0].date, { month: 'short', year: 'numeric' })}</span>
                <span>{day(dates.at(-1).date, { month: 'short', year: 'numeric' })}</span>
              </>
            )}
            {(preview !== null || wanted !== null) && dates[index] && (
              <output>{day(dates[index].date)}</output>
            )}
          </div>
          <button
            className="icon"
            aria-label="Next acquisition"
            disabled={index >= dates.length - 1}
            onClick={() => go(index + 1)}
          >
            <CaretRight />
          </button>
        </div>
      )}
      <button
        className="refresh"
        onClick={refresh}
        title="Refresh from S3"
        aria-label="Refresh from S3"
      >
        <ArrowClockwise className={pending ? 'turn' : ''} />
      </button>
    </div>
  )
}

function Observations({ against, close, point, frame, model, site, reference, notes, update }) {
  const [error, err] = useState('')
  function add(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.target))
    const next = [
      ...notes,
      {
        site: site.name,
        item: frame.item,
        date: frame.date,
        model: names[model],
        comparisonModel: names[against] || null,
        reference: reference ? referenceDate : null,
        epsg: site.epsg,
        easting: Math.round(site.west + point.x * W * 10),
        northing: Math.round(site.north - point.y * H * 10),
        ...values,
      },
    ]
    try {
      localStorage.setItem('sentinel-notes', JSON.stringify(next))
      update(next)
      close()
    } catch {
      err('Storage unavailable. Export this record to keep it.')
      exportNotes(next)
    }
  }
  return (
    <Dialog close={close} title={point ? 'Flag a feature' : 'Review notes'}>
      {point ? (
        <form onSubmit={add}>
          <p>
            {site.name} · {day(frame.date)} · {names[model]}
          </p>
          <label>
            Object type
            <select name="category">
              {[
                'Building or roof',
                'Storage tank',
                'Brick kiln',
                'Road or bridge',
                'Field boundary',
                'Canal or riverbank',
                'Vessel',
                'Vegetation',
                'Other',
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Observation
            <select name="observation">
              {[
                'Possible invented detail',
                'Missing detail',
                'Merged objects',
                'Split one object into several',
                'Broken edge',
                'Shifted geometry',
                'Looks consistent',
                'Unclear',
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Notes (optional)
            <textarea name="notes" rows="3" maxLength="500" />
          </label>
          <p>Saved only on this device. {error}</p>
          <button className="primary">Save observation</button>
        </form>
      ) : (
        <>
          {!notes.length && (
            <p>
              Use “Flag a feature” below the viewer, then select a point to record what you see.
            </p>
          )}
          {notes.map((n, i) => (
            <p key={i}>
              <strong>
                {n.site} · {n.category}
              </strong>
              <br />
              {n.date} · {n.model} · {n.observation}
              <br />
              {n.notes}
            </p>
          ))}
          {!!notes.length && (
            <button onClick={() => exportNotes(notes)} className="primary">
              Export JSON ({notes.length})
            </button>
          )}
        </>
      )}
    </Dialog>
  )
}
function Workbench({
  against,
  setAgainst,
  site,
  sites,
  choose,
  model,
  setModel,
  notes,
  update,
  openMap,
}) {
  const [guided] = useState(() => {
    const q = new URLSearchParams(location.search)
    return (
      hasReference(site) &&
      !site.camera &&
      (q.has('example') || !q.has('imagery') || q.get('imagery') === 'archive')
    )
  })
  const [grid, showGrid] = useState(() => {
    const mode = new URLSearchParams(location.search).get('grid')
    return mode === '1' ? 'all' : mode === 'swipe' || (!mode && against) ? 'swipe' : 'three'
  })
  const [custom, configure] = useState(null)
  const [imagery, showImagery] = useState(() => {
    const key = new URLSearchParams(location.search).get('imagery')
    if (['world', 'open'].includes(key)) return key
    return guided ? 'archive' : 'world'
  })
  function openImagery(key, asGrid = 'three') {
    const url = new URL(location.href)
    if (key !== 'xyz') url.searchParams.set('imagery', key)
    else url.searchParams.delete('imagery')
    url.searchParams.set('grid', asGrid === 'all' ? '1' : asGrid)
    history.replaceState(null, '', url)
    showGrid(asGrid)
    showImagery(key)
    if (asGrid !== 'swipe' && against && !advanced) setAgainst('')
    if (advanced && !document.querySelector('.grid-dialog')?.matches(':focus-within'))
      scrollTo({ top: 0 })
  }
  const [focus, setFocus] = useState(guided ? examples[site.id] : site.focus || null)
  const { frame, dates, pending, message, select, refresh } = useScene(site, guided)
  const [advanced, expand] = useState(false)
  const [mode, setMode] = useState('split')
  const [reference, compare] = useState(guided && !against)
  const [retry, restart] = useState(0)
  const [marking, mark] = useState(false)
  const [point, place] = useState(null)
  const left = reference ? '' : against
  const outputs = usePredictions(
    site,
    frame,
    grid === 'all'
      ? ['bicubic', 'quick', 'rgb', 'srnet', 'sen2sr', 'opensr', 'plus']
      : [model, against],
    retry,
  )
  const prediction = outputs[model] || {},
    comparison = outputs[left] || {}
  const openGrid = () => openImagery(imagery, 'all')
  const ready = !!prediction.pixels && (!left || !!comparison.pixels)
  function inspect() {
    setAgainst('')
    select(site.dates[0])
    compare(true)
    setMode('split')
    setFocus({ ...examples[site.id] })
    document.querySelector('.viewer')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  function toggle() {
    setFocus(null)
    setAgainst('')
    if (!reference) {
      const near = site.dates.find((d) => d.date.startsWith('2018'))
      if (near) select(near)
    } else if (frame?.date.startsWith('2018')) refresh()
    compare(!reference)
  }
  function save() {
    if (!prediction.pixels) return
    const image = raster(prediction.pixels, W * S, H * S)
    download(image.toDataURL(), 'sentinel-' + site.id + '-' + frame.date + '-' + model + '-4x.png')
  }
  return (
    <main className="explorer">
      <React.Suspense
        fallback={
          <div className="map-wait" role="status">
            Opening comparison…
          </div>
        }
      >
        <ModelGrid
          {...{
            site,
            sites,
            cases,
            choose,
            frame,
            pending,
            message,
            outputs,
            custom,
            configure,
            focus,
            day,
            model,
            setModel,
            openMap,
            against,
            setAgainst,
            save,
          }}
          layout={grid}
          setLayout={(mode) => openImagery(imagery, mode)}
          source={imagery}
          change={(value) => openImagery(value, grid)}
          retry={() => restart((n) => n + 1)}
          timeline={<Timeline {...{ dates, frame, select, pending, refresh }} />}
        />
      </React.Suspense>
      <details className="advanced" onToggle={(e) => expand(e.currentTarget.open)}>
        <summary>Analysis tools · Blend, difference and feature notes</summary>
        {advanced && (
          <div className="advanced-tools">
            <section className="workspace">
              <div className="heading">
                <div className="location">
                  <h1>
                    {site.name}
                    {site.state && <span>, {site.state}</span>}
                  </h1>
                  <a
                    href={'https://www.openstreetmap.org/#map=15/' + site.lat + '/' + site.lon}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MapPin size={14} />
                    {coordinates(site)}
                    <ArrowUpRight size={12} />
                  </a>
                </div>
                <div className="actions">
                  <div className="modes">
                    {modes.map(([id, name, Icon]) => (
                      <button key={id} aria-pressed={mode === id} onClick={() => setMode(id)}>
                        <Icon size={17} />
                        {name}
                      </button>
                    ))}
                    <button
                      onClick={openGrid}
                      className="grid-button"
                      title="Compare all models in a synchronized grid"
                    >
                      <GridFour size={17} />
                      Grid
                    </button>
                  </div>
                  <button
                    className="save"
                    title="Download 4× PNG"
                    aria-label="Download 4× PNG"
                    disabled={!ready}
                    onClick={save}
                  >
                    <DownloadSimple size={19} />
                  </button>
                </div>
              </div>
              {!frame && site.custom ? (
                <div className="viewer patch-loading" role="status">
                  {pending ? <Crosshair size={36} className="turn" /> : <MapTrifold size={36} />}
                  <strong>{pending || 'Patch unavailable'}</strong>
                  <p>
                    {pending
                      ? dates.length
                        ? 'Reading this patch from S3 can take a minute. You can also select another acquisition below.'
                        : 'Looking for recent Sentinel-2 acquisitions that cover the frame.'
                      : message}
                  </p>
                  <div>
                    <button className="outline" onClick={openMap}>
                      <MapTrifold size={17} />
                      Change patch
                    </button>
                    {!pending && (
                      <button className="primary" onClick={refresh}>
                        <ArrowClockwise size={16} />
                        Retry
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <Viewer
                  {...{
                    frame,
                    site,
                    mode,
                    model,
                    reference,
                    marking,
                    prediction,
                    focus,
                    comparison,
                    left,
                    setAgainst,
                    openImagery,
                    setModel,
                  }}
                  onRetry={() => restart((n) => n + 1)}
                  onMark={(p) => {
                    mark(false)
                    place({ p, frame })
                  }}
                />
              )}

              <div className="meta">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="status" role="status">
                    <i className={pending ? 'loading' : frame?.live ? 'ok' : ''} />
                    {pending || (frame?.live ? 'Live S3' : frame ? 'Snapshot' : 'No image')}
                  </span>
                  {frame && (
                    <>
                      <a
                        className="source-link"
                        href={itemUrl(frame.item)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Sentinel-2{frame.item[2]} L2A <ArrowUpRight size={13} />
                      </a>
                      <span title="Cloud and shadow in this crop">
                        <Cloud size={16} />
                        {+frame.cloud.toFixed(1)}% cloud
                      </span>
                    </>
                  )}
                </div>
                <div className="imagery-actions">
                  <button className="reference" onClick={() => openImagery('world')}>
                    <ImageSquare size={17} />
                    High-res imagery
                  </button>
                  {site.custom && frame && (
                    <button className="reference" onClick={openMap}>
                      <MapTrifold size={17} />
                      Change patch
                    </button>
                  )}
                  {hasReference(site) && (
                    <button className="reference" aria-pressed={reference} onClick={toggle}>
                      <ImageSquare size={17} />
                      {reference ? 'Back to Sentinel-2' : 'Compare 2018 reference'}
                    </button>
                  )}
                </div>
              </div>
              {((message && frame) || reference || frame?.cloud > 2) && (
                <p className="notice" role="status">
                  {message}{' '}
                  {reference &&
                    'DigitalGlobe · 1 Feb 2018 · 1 m display grid. Allow for changes between dates and small alignment shifts.'}{' '}
                  {frame?.cloud > 2 && 'Cloud or shadow may obscure this scene.'}
                </p>
              )}
              <div className="inspection">
                <div>
                  <h3>{site.target}</h3>
                  <p>
                    {reference && frame?.date === '2018-02-03'
                      ? examples[site.id].caption
                      : site.note}
                  </p>
                  {site.id === 'kochi' && (
                    <a className="study-link" href="?lab=tanks">
                      Test eight Sentinel-2 dates ↗
                    </a>
                  )}
                  <a className="study-link" href="?lab=detect">
                    Try the detection lab ↗
                  </a>
                  <a className="study-link" href="./talk/">
                    View case slides ↗
                  </a>
                  {hasReference(site) && (
                    <button className="example" onClick={inspect}>
                      <Crosshair size={16} />
                      {examples[site.id].name} in 2018
                    </button>
                  )}
                </div>
                <button className="outline" disabled={!ready} onClick={() => mark(!marking)}>
                  <Flag size={16} />
                  {marking ? 'Cancel' : 'Flag a feature'}
                </button>
              </div>
            </section>
            <aside>
              <div className="model">
                <div className="sect-title">
                  <h2>Super-resolution</h2>
                  <span className="factor">4×</span>
                </div>
                <ModelPicker {...{ model, setModel }} />
                <div className="runtime">
                  <i
                    className={
                      prediction.pixels ? 'ok' : frame && !prediction.error ? 'loading' : ''
                    }
                  />
                  {prediction.provider ||
                    prediction.stage ||
                    (prediction.error ? 'Unavailable' : !frame ? 'Awaiting image' : 'Preparing…')}
                  {prediction.pixels && prediction.ms != null && (
                    <span>{(prediction.ms / 1000).toFixed(2)} s</span>
                  )}
                  <span>On device</span>
                </div>
              </div>
              <div className="sites">
                <div className="sect-title">
                  <h2>Study sites</h2>
                  <span>{sites.length + cases.length} locations</span>
                </div>
                <label className="case-menu">
                  <span>{site.study ? site.name : 'Kilns & APERTURE sites'}</span>
                  <CaretDown />
                  <select
                    aria-label="Research examples"
                    value={site.study ? site.id : ''}
                    onChange={(e) => choose(cases.find((c) => c.id === e.target.value))}
                  >
                    <option value="" disabled>
                      Archived comparison sites
                    </option>
                    {cases.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} · {c.state}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="site-list">
                  {sites.map((s) => (
                    <button key={s.id} aria-pressed={s === site} onClick={() => choose(s)}>
                      <img src={'./scenes/' + s.id + '/thumb.webp'} alt="" />
                      <span>
                        <b>{s.name}</b>
                        <small>
                          {s.state} · {s.type}
                        </small>
                      </span>
                      {s.id === site.id && <Check size={17} weight="bold" />}
                    </button>
                  ))}
                </div>
              </div>
              <p className="disclaimer">
                <Info size={17} />
                The 2.5 m grid shows estimated detail. Verify objects against independent imagery.
              </p>
            </aside>
          </div>
        )}
      </details>
      {point && (
        <Observations
          {...{ site, model, reference, notes, update }}
          against={left}
          point={point.p}
          frame={point.frame}
          close={() => place(null)}
        />
      )}
    </main>
  )
}
function App({ sites }) {
  const [site, setSite] = useState(
    () =>
      initialPatch ||
      cases.find((c) => c.id === location.hash.slice(1)) ||
      sites.find((s) => s.id === location.hash.slice(1)) ||
      sites.find((s) => preset && examples[s.id]?.id === preset) ||
      sites[0],
  )
  const [model, changeModel] = useState(
    Object.hasOwn(names, params.get('model')) ? params.get('model') : 'rgb',
  )
  const [against, changeLeft] = useState(
    Object.hasOwn(names, params.get('against')) && params.get('against') !== model
      ? params.get('against')
      : '',
  )
  function setAgainst(value) {
    changeLeft(value)
    const url = new URL(location.href)
    if (value) url.searchParams.set('against', value)
    else url.searchParams.delete('against')
    history.replaceState(null, '', url)
  }
  const [dialog, open] = useState(params.get('map') === '1' ? 'map' : null)
  const [notes, update] = useState(readNotes)
  const [mapCenter, centerMap] = useState(null)
  function openMap(point) {
    centerMap(Number.isFinite(point?.lat) ? point : null)
    open('map')
  }
  const [started, start] = useState(dialog !== 'map')
  const [revision, refresh] = useState(0)
  function setModel(value) {
    if (value === against) setAgainst(model)
    changeModel(value)
    const url = new URL(location.href)
    url.searchParams.set('model', value)
    history.replaceState(null, '', url)
  }
  function closeMap() {
    const url = new URL(location.href)
    url.searchParams.delete('map')
    history.replaceState(null, '', url)
    open(null)
    start(true)
  }
  function choose(next, selected = model) {
    const url = new URL(location.href)
    changeLeft('')
    for (const key of ['map', 'example', 'lat', 'lon', 'against', 'imagery', 'grid'])
      url.searchParams.delete(key)
    url.hash = next.custom ? '' : next.id
    if (next.custom) {
      url.searchParams.set('lat', next.lat)
      url.searchParams.set('lon', next.lon)
    }
    if (['1', 'swipe'].includes(new URL(location.href).searchParams.get('grid'))) {
      url.searchParams.set('grid', new URL(location.href).searchParams.get('grid'))
    }
    if (next.camera) {
      url.searchParams.set('grid', 'three')
      url.searchParams.set('imagery', 'world')
    }
    url.searchParams.set('model', selected)
    history.replaceState(null, '', url)
    setSite(next)
    changeModel(selected)
    refresh((n) => n + 1)
    open(null)
    start(true)
    if (innerWidth < 900) scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <>
      <header className="explorer-head">
        <div className="shell flex items-center justify-between">
          <div className="brand">
            <img src="./lens.svg" alt="" />
            Sentinel Lens<span>Super-resolution explorer</span>
          </div>
          <nav>
            <a className="tank-link" href="?lab=detect">
              Detection lab
            </a>
            <button className="map-launch" onClick={openMap}>
              <MapTrifold size={18} />
              Pick on map
            </button>
            <button onClick={() => open('notes')} aria-label="Review notes">
              <Notebook size={18} />
              <span>Notes{notes.length ? ' (' + notes.length + ')' : ''}</span>
            </button>
            <button onClick={() => open('method')} aria-label="How it works">
              <Info size={18} />
              <span>How it works</span>
            </button>
            <a href={repo} target="_blank" rel="noreferrer" aria-label="GitHub repository">
              <GithubLogo size={19} weight="fill" />
              <span>GitHub</span>
              <ArrowUpRight size={13} />
            </a>
          </nav>
        </div>
      </header>
      <div className="shell explorer-shell">
        {started && (
          <Workbench
            key={site.id + revision}
            {...{ site, sites, choose, model, setModel, notes, update, against, setAgainst }}
            openMap={openMap}
          />
        )}
        <footer>
          Contains modified Copernicus Sentinel data · Earth Search / AWS{' '}
          <button onClick={() => open('method')}>
            Data &amp; methods <ArrowUpRight size={13} />
          </button>
        </footer>
      </div>
      {dialog === 'map' && (
        <React.Suspense
          fallback={
            <div className="map-wait" role="status">
              Loading map…
            </div>
          }
        >
          <PatchMap
            sites={sites}
            site={mapCenter || site}
            model={model}
            close={closeMap}
            run={choose}
          />
        </React.Suspense>
      )}
      {dialog === 'method' && <Method close={() => open(null)} />}
      {dialog === 'notes' && <Observations notes={notes} close={() => open(null)} />}
    </>
  )
}
const root = createRoot(document.querySelector('#root'))
if (params.get('lab') === 'detect') {
  const Detection = React.lazy(() => import('./Detection'))
  document.title = 'Detection lab · Sentinel Lens'
  root.render(
    <React.Suspense fallback={null}>
      <Detection />
    </React.Suspense>,
  )
} else if (params.get('lab') === 'tanks') {
  const Study = React.lazy(() => import('./TankStudy'))
  document.title = 'Kochi tank study · Sentinel Lens'
  root.render(
    <React.Suspense fallback={<div className="map-wait">Opening study…</div>}>
      <Study />
    </React.Suspense>,
  )
} else
  fetch('./scenes/index.json')
    .then((r) => r.json())
    .then((sites) => root.render(<App sites={sites} />))
    .catch(() =>
      root.render(
        <button className="primary" onClick={() => location.reload()}>
          Site list unavailable · Retry
        </button>,
      ),
    )
