import React, { useState, useRef, useEffect, useMemo, useLayoutEffect } from 'react'
import {
  MapTrifold,
  ArrowsLeftRight,
  X,
  CaretDown,
  DownloadSimple,
  GlobeHemisphereWest,
  Plus,
  Minus,
  Scan,
  LinkSimple,
  ArrowClockwise,
  Crosshair,
} from '@phosphor-icons/react'
import { labels, CustomXYZ } from './CompareImagery'
import { Raster } from './Viewer'
import { names, ModelOptions } from './ModelPicker'
import { usesNir, S } from './pixels'
import { hasReference } from './imagery'
import { coordinates } from './geo'
import { findDifferences } from './disagreement'
import { registration } from './registration'
import { cameraView, navigate, startCamera, layerMatrix, mapFrame } from './gridCamera'
import MapLayer from './MapLayer'
import './grid.css'

const panels = ['reference', 'original', 'sen2sr', 'opensr', 'quick', 'srnet', 'rgb', 'plus']
const title = { ...names, original: 'Sentinel-2', reference: 'Reference' }

function Archive({ site, view }) {
  const [error, fail] = useState(false)
  const [ready, loaded] = useState(false)
  return (
    <>
      {!ready && (
        <div className="cell-status">{error ? 'Reference unavailable' : 'Opening reference…'}</div>
      )}
      {!error && (
        <img
          className="grid-image"
          draggable={false}
          style={{ transform: layerMatrix(view, 10) }}
          alt="DigitalGlobe on 1 February 2018"
          src={'./reference/' + site.id + '.webp'}
          onLoad={() => loaded(true)}
          onError={() => fail(true)}
        />
      )}
    </>
  )
}

function gesture(points) {
  const [a, b] = Array.from(points.values())
  if (!b) return { x: a[0], y: a[1], gap: 1 }
  return {
    x: (a[0] + b[0]) / 2,
    y: (a[1] + b[1]) / 2,
    gap: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])),
  }
}

function useGestures(stage, view, move, reset) {
  const pointers = useRef(new Map())
  const start = useRef(null)
  function point(e) {
    const box = e.currentTarget.getBoundingClientRect()
    return [e.clientX - box.left, e.clientY - box.top]
  }
  function begin(el) {
    start.current = { ...gesture(pointers.current), el, view }
  }
  function clear() {
    stage.current?.classList.remove('pointing')
  }
  function down(e) {
    if (e.button !== 0 || (pointers.current.size && start.current.el !== e.currentTarget)) return
    clear()
    pointers.current.set(e.pointerId, point(e))
    e.currentTarget.setPointerCapture(e.pointerId)
    begin(e.currentTarget)
  }
  function drag(e) {
    const [x, y] = point(e)
    if (!pointers.current.has(e.pointerId)) {
      if (pointers.current.size || e.pointerType === 'touch') return
      const el = stage.current
      el.style.setProperty('--target-x', x + 'px')
      el.style.setProperty('--target-y', y + 'px')
      el.classList.add('pointing')
      return
    }
    pointers.current.set(e.pointerId, [x, y])
    const from = start.current,
      to = gesture(pointers.current)
    move(
      navigate(
        from.view,
        to.gap / from.gap,
        from.x - view.w / 2,
        from.y - view.h / 2,
        to.x - from.x,
        to.y - from.y,
      ),
    )
  }
  function up(e) {
    if (!pointers.current.delete(e.pointerId)) return
    if (pointers.current.size) begin(e.currentTarget)
    else start.current = null
  }
  const latest = useRef(null)
  latest.current = view
  useEffect(() => {
    const el = stage.current
    function wheel(e) {
      const pane = e.target.closest('.grid-pane')
      if (!pane || !latest.current) return
      e.preventDefault()
      const box = pane.getBoundingClientRect()
      const delta = e.deltaY * (e.deltaMode ? 16 : 1)
      const factor = Math.exp(Math.max(-0.5, Math.min(0.5, -delta * 0.0025)))
      move(
        navigate(
          latest.current,
          factor,
          e.clientX - box.left - box.width / 2,
          e.clientY - box.top - box.height / 2,
        ),
      )
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [stage, move])
  function key(e) {
    const steps = {
      ArrowLeft: [45, 0],
      ArrowRight: [-45, 0],
      ArrowUp: [0, 45],
      ArrowDown: [0, -45],
    }
    if (steps[e.key]) move(navigate(view, 1, 0, 0, ...steps[e.key]))
    else if (['+', '=', '-'].includes(e.key)) move(navigate(view, e.key === '-' ? 1 / 1.5 : 1.5))
    else if (e.key === '0' || e.key === 'Home') reset()
    else return
    e.preventDefault()
  }
  return {
    onPointerDown: down,
    onPointerMove: drag,
    onPointerUp: up,
    onPointerCancel: up,
    onLostPointerCapture: up,
    onPointerLeave: clear,
    onKeyDown: key,
    onDoubleClick: (e) => {
      const [x, y] = point(e)
      move(navigate(view, 2, x - view.w / 2, y - view.h / 2))
    },
  }
}

function Divider({ pos, slide }) {
  function drag(e) {
    const box = e.currentTarget.parentNode.getBoundingClientRect()
    slide(Math.min(100, Math.max(0, ((e.clientX - box.left) * 100) / box.width)))
  }
  return (
    <div
      className="grid-divider"
      style={{ left: pos + '%' }}
      role="slider"
      tabIndex={0}
      aria-label="Swipe divider"
      aria-valuenow={Math.round(pos)}
      aria-valuemin={0}
      aria-valuemax={100}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        drag(e)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e)
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') slide(Math.max(0, pos - 3))
        else if (e.key === 'ArrowRight') slide(Math.min(100, pos + 3))
        else if (e.key === 'Home') slide(0)
        else if (e.key === 'End') slide(100)
        else return
        e.preventDefault()
      }}
    >
      <span>
        <ArrowsLeftRight size={20} />
      </span>
    </div>
  )
}

export default function ModelGrid({
  site,
  frame,
  timeline,
  sites,
  cases,
  choose,
  against,
  setAgainst,
  save,
  pending,
  message,
  outputs,
  retry,
  source,
  change,
  custom,
  configure,
  focus,
  day,
  layout,
  setLayout,
  model,
  setModel,
  openMap,
}) {
  const stage = useRef(),
    sample = useRef()
  const [baseline, include] = useState(model === 'bicubic')
  const [cursor, track] = useState(true)
  const [size, resize] = useState([0, 0])
  const [pos, slide] = useState(50)
  const [preset, compare] = useState(() => {
    const key = new URLSearchParams(location.search).get('pair')
    return ['raw', 'sentinel'].includes(key) ? key : 'prediction'
  })
  const pair = against ? 'models' : preset
  useEffect(() => {
    const url = new URL(location.href)
    if (layout === 'swipe' && pair !== 'prediction' && !against) url.searchParams.set('pair', pair)
    else url.searchParams.delete('pair')
    history.replaceState(null, '', url)
  }, [layout, pair, against])
  const reg = useMemo(() => registration(site), [site])
  const [camera, move] = useState(() => site.camera || startCamera(reg, focus))
  const view = useMemo(
    () => cameraView(reg, Math.max(1, size[0]), Math.max(1, size[1]), camera),
    [reg, size, camera],
  )
  const reset = () => move({ dx: 0, dy: 0, zoom: 1 })
  const gestures = useGestures(stage, view, move, reset)
  const all = layout === 'all',
    swipe = layout === 'swipe'
  const ids = all
    ? baseline
      ? [...panels, 'bicubic']
      : panels
    : swipe
      ? [pair === 'raw' ? model : pair === 'prediction' ? 'original' : 'reference', 'swipe']
      : ['reference', 'original', model]
  const models = all ? ids.slice(2) : swipe && against ? [against, model] : [model]
  const done = models.filter((m) => outputs[m]?.pixels).length
  const failed = models.some((m) => outputs[m]?.error)
  const ready = done === models.length
  const form = source === 'xyz' && !custom
  const left = against || (pair === 'sentinel' ? 'original' : 'reference'),
    right = pair === 'raw' ? 'original' : model
  const [spots, changeSpot] = useState(null)
  const active = spots?.frame === frame ? spots : null
  function find() {
    const list = active?.list || findDifferences(panels.slice(2).map((id) => outputs[id].pixels))
    const index = active ? (active.index + 1) % list.length : 0
    if (list.length) move(startCamera(reg, list[index]))
    changeSpot({ frame, list, index })
  }
  useLayoutEffect(() => {
    const el = sample.current
    const measure = () => resize([el.clientWidth, el.clientHeight])
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    return () => observer.disconnect()
  }, [layout, ids[0]])
  function renderLayer(id) {
    if (!size[0]) return null
    if (id === 'reference')
      return source === 'archive' ? (
        <Archive site={site} view={view} />
      ) : (
        !form && <MapLayer key={source} {...{ view, source, custom }} />
      )
    const original = id === 'original'
    const layer = original ? frame : outputs[id]
    const scale = original ? 1 : S
    return layer?.pixels ? (
      <Raster
        pixels={layer.pixels}
        scale={scale}
        style={{
          transform: layerMatrix(view, scale),
          imageRendering: original ? 'pixelated' : 'auto',
        }}
      />
    ) : (
      <div className="cell-status" role="status">
        {layer?.error ? (
          <button title={layer.reason} onClick={retry}>
            <ArrowClockwise />
            Retry {title[id]}
          </button>
        ) : (
          <>
            {layer?.stage && <i className="loading" />}
            {layer?.stage || (!frame ? (pending ? 'Waiting for image' : 'No input') : 'Queued')}
          </>
        )}
      </div>
    )
  }
  const label = (id) => (id === 'reference' ? labels[source] : title[id])
  const current = mapFrame(view, true)
  const metersPerPixel = (40075016.686 * Math.cos((current.lat * Math.PI) / 180)) / view.size
  const scale = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]
    .filter((m) => m / metersPerPixel <= Math.min(88, view.w * 0.42))
    .at(-1)
  const referenceMenu = (
    <label className="grid-select source-select">
      <GlobeHemisphereWest size={16} /> {labels[source]} <CaretDown size={13} />
      <select
        aria-label="High-resolution reference"
        value={source}
        onChange={(e) => change(e.target.value)}
      >
        {hasReference(site) && <option value="archive">DigitalGlobe · 1 Feb 2018</option>}
        <option value="world">World Imagery · Esri embed</option>
        <option value="open">OpenAerialMap · XYZ</option>
        <option value="xyz">Custom XYZ…</option>
      </select>
    </label>
  )
  const modelMenu = (
    <label className="grid-select model-select">
      {names[model]} <CaretDown size={13} />
      <select
        aria-label="Super-resolution model"
        value={model}
        onChange={(e) => setModel(e.target.value)}
      >
        <ModelOptions />
      </select>
    </label>
  )
  return (
    <section className="grid-dialog" aria-label="Compare imagery">
      <div>
        <div className="grid-bar">
          <div className="grid-title">
            <button
              aria-label="Change patch on map"
              onClick={() => openMap(current)}
              title="Recenter map here"
            >
              <MapTrifold weight="duotone" size={25} />
            </button>
            <label className="grid-site">
              <b>{site.custom ? site.name : site.name + ', ' + site.state}</b>
              <CaretDown size={15} />
              <select
                aria-label="Study site"
                value={site.id}
                onChange={(e) => choose([...sites, ...cases].find((s) => s.id === e.target.value))}
              >
                {site.custom && <option value={site.id}>{coordinates(site)}</option>}
                <optgroup label="Study sites">
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {s.type}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Kilns and APERTURE">
                  {cases.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {s.state}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
          </div>
          <div className="grid-tabs">
            {Object.entries({ three: 'Compare', all: 'All models', swipe: 'Swipe' }).map(
              ([mode, name]) => (
                <button key={mode} aria-pressed={layout === mode} onClick={() => setLayout(mode)}>
                  {name}
                </button>
              ),
            )}
          </div>
          <div className="grid-tools">
            <div className="grid-zoom">
              <button
                onClick={() => move(navigate(view, 1 / 1.5))}
                disabled={view.zoom <= view.min + 0.001}
                aria-label="Zoom grid out"
              >
                <Minus />
              </button>
              <button title="Reset to 1×" aria-label="Reset grid zoom" onClick={reset}>
                {Math.round(view.zoom * 100)}%
              </button>
              <button
                onClick={() => move(navigate(view, 1.5))}
                disabled={view.zoom >= 16}
                aria-label="Zoom grid in"
              >
                <Plus />
              </button>
            </div>
            <button
              className="tool"
              aria-label="Fit whole patch"
              title="Fit whole patch"
              onClick={() => move({ zoom: 0, dx: 0, dy: 0 })}
            >
              <Scan />
            </button>
            <button
              className="tool"
              aria-label="Linked crosshair"
              title="Linked crosshair"
              aria-pressed={cursor}
              onClick={() => track(!cursor)}
            >
              <Crosshair />
            </button>
          </div>
          {!all && (
            <button
              className="tool save"
              disabled={!outputs[model]?.pixels}
              onClick={save}
              title="Download model output"
              aria-label="Download 4× PNG"
            >
              <DownloadSimple size={18} />
            </button>
          )}
        </div>
        {(all || swipe) && (
          <div className="grid-info">
            {all ? (
              <label className="baseline">
                <input
                  type="checkbox"
                  checked={baseline}
                  onChange={(e) => include(e.target.checked)}
                />
                Bicubic
              </label>
            ) : (
              <>
                {modelMenu}
                {left === 'reference' && referenceMenu}
              </>
            )}
            {swipe && (
              <label className="grid-select">
                {pair === 'models'
                  ? names[against] + ' ↔ Model'
                  : pair === 'prediction'
                    ? 'Ref ↔ Model'
                    : pair === 'raw'
                      ? 'Ref ↔ S2'
                      : 'S2 ↔ Model'}
                <CaretDown size={13} />
                <select
                  aria-label="Swipe pair"
                  value={against || pair}
                  onChange={(e) => {
                    const key = e.target.value
                    if (Object.hasOwn(names, key)) setAgainst(key)
                    else {
                      setAgainst('')
                      compare(key)
                    }
                  }}
                >
                  <option value="prediction">
                    {labels[source]} ↔ {names[model]}
                  </option>
                  <option value="sentinel">Sentinel-2 ↔ {names[model]}</option>
                  <option value="raw">{labels[source]} ↔ Sentinel-2</option>
                  <ModelOptions exclude={model} />
                </select>
              </label>
            )}
            {all && (
              <button
                className="grid-find"
                disabled={!ready || active?.list.length === 0}
                title="Visit 160 m squares with the largest differences in predicted detail. This does not measure accuracy."
                onClick={find}
              >
                {active
                  ? active.list.length
                    ? 'Next difference · ' + (active.index + 1) + '/' + active.list.length
                    : 'No differences'
                  : 'Find differences'}
              </button>
            )}
            <span className="grid-help">
              <LinkSimple size={16} />
              Linked zoom &amp; pan
            </span>
            <span role="status" className="grid-progress">
              <i className={ready ? 'ok' : failed ? '' : 'loading'} />
              {all
                ? done + ' / ' + models.length + ' ready'
                : ready
                  ? outputs[model].provider
                  : failed
                    ? 'Failed'
                    : frame
                      ? 'Running'
                      : 'Waiting'}
            </span>
          </div>
        )}
        {(pending || message || frame?.cloud > 2 || !frame) && (
          <div role="status" className="grid-notice">
            {pending ||
              message ||
              (!frame ? 'No image available.' : 'Cloud or shadow may obscure this patch.')}
          </div>
        )}
        <div
          className={
            'model-matrix ' +
            layout +
            (all && baseline ? ' with-baseline' : '') +
            (cursor ? ' cursor-on' : '')
          }
          ref={stage}
        >
          {ids.map((id, index) => {
            const sliding = id === 'swipe',
              original = id === 'original',
              ref = id === 'reference'
            const detail = original
              ? '10 m'
              : ref
                ? source === 'archive'
                  ? '1 m'
                  : 'High-res'
                : id === 'bicubic'
                  ? 'Baseline'
                  : usesNir(id)
                    ? 'RGB + NIR'
                    : 'RGB'
            const embedded = (ref || (sliding && left === 'reference')) && source === 'world'
            return (
              <section
                key={id}
                className="grid-cell"
                data-layer={id}
                aria-label={sliding ? 'Swipe comparison' : label(id)}
              >
                <div className="cell-heading">
                  {sliding ? (
                    <>
                      <strong>{label(left)}</strong>
                      <ArrowsLeftRight />
                      <strong>{label(right)}</strong>
                    </>
                  ) : (
                    <>
                      {ref ? (
                        referenceMenu
                      ) : !all && !swipe && !original ? (
                        modelMenu
                      ) : all && !original ? (
                        <button
                          title={'Inspect ' + title[id] + ' in Compare'}
                          onClick={() => {
                            setModel(id)
                            setLayout('three')
                          }}
                        >
                          {title[id]} ↗
                        </button>
                      ) : (
                        <strong>{label(id)}</strong>
                      )}
                      <span>
                        {original
                          ? frame
                            ? day(frame.date) + ' · 10 m'
                            : '10 m'
                          : ref
                            ? source === 'archive'
                              ? 'High-res · 1 m'
                              : 'High-res'
                            : id === 'bicubic'
                              ? 'Baseline'
                              : '4× · ' + detail}
                      </span>
                    </>
                  )}
                </div>
                <div className="grid-pane" ref={index === 0 ? sample : null}>
                  {sliding ? (
                    <>
                      {renderLayer(left)}
                      <div
                        className="grid-clip"
                        style={{
                          clipPath: 'inset(0 0 ' + (embedded ? '26px' : '0') + ' ' + pos + '%)',
                        }}
                      >
                        {renderLayer(right)}
                      </div>
                    </>
                  ) : (
                    renderLayer(id)
                  )}
                  <div
                    className={'grid-surface' + (embedded ? ' embedded' : '')}
                    role="group"
                    aria-label={'Pan and zoom ' + (sliding ? 'comparison' : label(id))}
                    tabIndex={0}
                    {...gestures}
                  />
                  <span className="target" aria-hidden="true" />
                  {sliding && <Divider {...{ pos, slide }} />}
                  {(original || sliding) && scale && (
                    <div className="grid-scale" style={{ width: scale / metersPerPixel }}>
                      {scale} m
                    </div>
                  )}
                </div>
              </section>
            )
          })}
        </div>
        {timeline}
        <div className="grid-foot">
          {!all && !swipe && (
            <span className="link-status">
              <LinkSimple size={15} /> Linked zoom &amp; pan{' '}
              {ready && '· ' + outputs[model].provider}
            </span>
          )}
          {site.study && <a href="./talk/">Case slides ↗</a>}
          {site.study && (
            <a href={site.study} target="_blank" rel="noreferrer">
              {site.credit} ↗
            </a>
          )}
          {site.id === 'kochi' && <a href="?lab=tanks">Eight-date tank study ↗</a>}
          <span title={coordinates(site)}>
            {frame?.live ? 'Live S3' : frame ? 'Snapshot' : 'Sentinel-2'} · Copernicus Sentinel data
          </span>
          <span>
            {source === 'archive' ? (
              '© DigitalGlobe · OIN · CC BY 4.0'
            ) : source === 'open' ? (
              <a target="_blank" rel="noreferrer" href="https://openaerialmap.org/">
                © OIN contributors · OpenAerialMap · CC BY 4.0
              </a>
            ) : source === 'world' ? (
              <a
                href="https://www.arcgis.com/home/item.html?id=bc5d31b3d98340b29ef1402592cdb8df"
                target="_blank"
                rel="noreferrer"
              >
                Esri World Imagery ↗
              </a>
            ) : (
              <button onClick={() => configure(null)}>{custom?.credit} · Edit XYZ</button>
            )}
          </span>
          <span>
            {all && active ? 'Differences show model disagreement.' : '4× detail is estimated.'}{' '}
            Reference dates and alignment may differ.
          </span>
        </div>
        {form && (
          <div className="grid-xyz">
            <div>
              <CustomXYZ configure={configure} />
              <button className="icon" aria-label="Cancel XYZ" onClick={() => change('open')}>
                <X />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
