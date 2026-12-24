import React, { useLayoutEffect, useMemo, useEffect, useState, useRef } from 'react'
import {
  CaretLeft,
  CaretRight,
  ArrowsLeftRight,
  Plus,
  Minus,
  Scan,
  X,
  CaretDown,
  GlobeHemisphereWest,
} from '@phosphor-icons/react'
import { registration, viewport, xyzTiles } from './registration'
import { W, H, S } from './pixels'
import ModelPicker from './ModelPicker'
import './imagery.css'

export function World({ view }) {
  const ref = useRef()
  const [error, fail] = useState(false)
  const move = () =>
    ref.current?.contentWindow.postMessage(
      { type: 'view', lon: view.lon, lat: view.lat, z: view.z },
      '*',
    )
  useLayoutEffect(() => {
    function receive(event) {
      if (event.source !== ref.current?.contentWindow) return
      if (event.data === 'map-ready') move()
      if (event.data === 'map-error') fail(true)
    }
    window.addEventListener('message', receive)
    move()
    return () => window.removeEventListener('message', receive)
  }, [view])
  return error ? (
    <div className="coverage">Map service unavailable. Choose another source.</div>
  ) : (
    <iframe
      title="World Imagery map"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      tabIndex={-1}
      ref={ref}
      src="./world.html"
      onLoad={move}
    />
  )
}
export const oam = 'https://global.imagery.hotosm.org/{z}/{x}/{y}.png'
export function XYZ({ view, source, credit, externalCredit = false }) {
  const ref = useRef()
  const [msg, status] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const ctx = ref.current.getContext('2d')
    ctx.clearRect(0, 0, view.w, view.h)
    status('Loading tiles…')
    const tiles = xyzTiles(view)
    let success = 0,
      errors = 0
    async function read() {
      while (tiles.length && !signal.aborted) {
        const { x, y, z, left, top } = tiles.shift()
        const url = source.replaceAll('{x}', x).replaceAll('{y}', y).replaceAll('{z}', z)
        try {
          const res = await fetch(url, {
            signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
          })
          if (res.status === 204 || res.status === 404) continue
          if (!res.ok) throw Error()
          const img = await createImageBitmap(await res.blob())
          if (!signal.aborted) {
            ctx.drawImage(img, Math.round(left), Math.round(top), 256, 256)
            success++
            if (success === 1) status('')
          }
          img.close()
        } catch {
          errors++
        }
      }
    }
    Promise.all(Array.from({ length: 5 }, read)).then(() => {
      if (signal.aborted) return
      status(
        !success
          ? errors
            ? 'Could not load tiles. Try another source.'
            : 'No coverage here. Try another source.'
          : errors
            ? 'Some tiles failed to load.'
            : '',
      )
    })
    return () => controller.abort()
  }, [source, view])
  return (
    <>
      <canvas ref={ref} width={view.w} height={view.h} />
      {msg && (
        <div className="coverage" role="status">
          {msg}
        </div>
      )}
      {!externalCredit && (
        <div className="xyz-credit">
          {source === oam ? (
            <a href="https://openaerialmap.org/" target="_blank" rel="noreferrer">
              © OIN contributors · OpenAerialMap · CC BY 4.0
            </a>
          ) : (
            credit
          )}
        </div>
      )}
    </>
  )
}
function Prediction({ view, pixels, pos, blend }) {
  const ref = useRef()
  useLayoutEffect(() => {
    ref.current.getContext('2d').putImageData(new ImageData(pixels, W * S, H * S), 0, 0)
  }, [pixels])
  return (
    <div
      className="hr-overlay"
      style={blend ? { opacity: (100 - pos) / 100 } : { clipPath: 'inset(0 0 0 ' + pos + '%)' }}
    >
      <canvas
        ref={ref}
        style={{ transform: 'matrix(' + view.matrix.join(',') + ')' }}
        width={W * S}
        height={H * S}
      />
    </div>
  )
}
export const labels = {
  archive: 'DigitalGlobe 2018',
  world: 'World Imagery',
  open: 'OpenAerialMap',
  xyz: 'Custom XYZ',
}
export default function Imagery({
  site,
  source,
  change,
  frame,
  model,
  setModel,
  prediction,
  pending,
  retry,
  custom,
  configure,
  openGrid,
  close,
}) {
  const root = useRef(),
    stage = useRef(),
    drag = useRef()
  const [size, resize] = useState([0, 0])
  const [level, zoom] = useState(0)
  const [offset, pan] = useState([0, 0])
  const [blend, mix] = useState(false)
  const [pos, split] = useState(50)
  const reg = useMemo(() => registration(site), [site])
  const view = useMemo(() => viewport(reg, ...size, level, offset), [reg, size, level, offset])
  const ready = !!prediction.pixels
  const waiting = source === 'xyz' && !custom
  useLayoutEffect(() => {
    root.current.showModal()
    const measure = () => resize([stage.current.clientWidth, stage.current.clientHeight])
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [])
  function position(e) {
    return Math.max(
      0,
      Math.min(100, ((e.clientX - stage.current.getBoundingClientRect().left) / view.w) * 100),
    )
  }
  function down(e) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      slide: !blend && ready && ((Math.abs(position(e) - pos) * view.w) / 100 < 32 || e.shiftKey),
    }
    if (drag.current.slide) split(position(e))
  }
  function up(e) {
    const d = drag.current
    drag.current = null
    if (!d || d.slide) return
    const rect = stage.current.getBoundingClientRect()
    let dx = d.x - e.clientX,
      dy = d.y - e.clientY
    if (Math.hypot(dx, dy) < 4) {
      dx = e.clientX - rect.left - view.w / 2
      dy = e.clientY - rect.top - view.h / 2
    }
    const bound = (v, max) => Math.max(-max, Math.min(max, v))
    pan([
      bound(offset[0] + dx / view.size, (Math.abs(reg.axes[0]) * W * S) / 2),
      bound(offset[1] + dy / view.size, (Math.abs(reg.axes[3]) * H * S) / 2),
    ])
  }
  return (
    <dialog
      ref={root}
      className="imagery"
      aria-label="Compare high-resolution imagery"
      onCancel={close}
      onClick={(e) => {
        if (e.target === root.current) close()
      }}
    >
      <div>
        <div className="hr-top">
          <h2>Compare imagery</h2>
          <button className="icon" onClick={close} aria-label="Close imagery">
            <X />
          </button>
        </div>
        <div className="hr-select">
          <div className="model-pick">
            <GlobeHemisphereWest size={20} />
            <b>{labels[source]}</b>
            <CaretDown size={16} />
            <select aria-label="Imagery source" value={source} onChange={(e) => change(e.target.value)}>
              <option value="world">World Imagery · Esri embed</option>
              <option value="open">OpenAerialMap · XYZ</option>
              <option value="xyz">Custom XYZ…</option>
            </select>
          </div>
          <div className="hr-modes">
            {[false, true].map((v) => (
              <button key={String(v)} aria-pressed={blend === v} onClick={() => mix(v)}>
                {v ? 'Blend' : 'Split'}
              </button>
            ))}
            <button onClick={openGrid}>Grid</button>
          </div>
          <ModelPicker model={model} setModel={setModel} label="Imagery comparison model" />
        </div>
        <div ref={stage} className="hr-scene">
          {waiting ? (
            <CustomXYZ configure={configure} />
          ) : (
            size[0] > 0 && (
              <>
                {source === 'world' ? (
                  <World view={view} />
                ) : (
                  <XYZ
                    view={view}
                    source={source === 'open' ? oam : custom.url}
                    credit={custom?.credit}
                  />
                )}
                {ready && <Prediction {...{ view, pos, blend }} pixels={prediction.pixels} />}
                <div
                  className="hr-gestures"
                  onPointerDown={down}
                  onPointerMove={(e) => {
                    if (drag.current?.slide) split(position(e))
                  }}
                  onPointerUp={up}
                  onPointerCancel={() => (drag.current = null)}
                >
                  {ready && !blend && (
                    <div className="splitter" style={{ left: pos + '%' }}>
                      <div className="knob">
                        <CaretLeft />
                        <CaretRight />
                      </div>
                      <input
                        type="range"
                        aria-label="Imagery divider"
                        value={Math.round(pos)}
                        onChange={(e) => split(+e.target.value)}
                      />
                    </div>
                  )}
                </div>
                {ready && blend && (
                  <label className="mix">
                    <ArrowsLeftRight />
                    Blend
                    <input
                      type="range"
                      aria-label="Imagery opacity"
                      value={Math.round(pos)}
                      onChange={(e) => split(+e.target.value)}
                    />
                    {Math.round(pos)}%
                  </label>
                )}
                {!ready && (
                  <div className="overlay-status" role="status">
                    {prediction.error ? (
                      <button onClick={retry}>Inference failed · Retry</button>
                    ) : (
                      prediction.stage ||
                      pending ||
                      (frame ? 'Preparing model' : 'No Sentinel-2 image available')
                    )}
                  </div>
                )}
                <div className="hr-zoom">
                  <button
                    aria-label="Zoom imagery out"
                    disabled={level <= -1 || view.z <= 14}
                    onClick={() => zoom(level - 1)}
                  >
                    <Minus />
                  </button>
                  <button
                    aria-label="Recenter imagery"
                    onClick={() => {
                      pan([0, 0])
                      zoom(0)
                      split(50)
                    }}
                  >
                    <Scan />
                  </button>
                  <button
                    aria-label="Zoom imagery in"
                    disabled={view.z >= 19}
                    onClick={() => zoom(level + 1)}
                  >
                    <Plus />
                  </button>
                </div>
              </>
            )
          )}
        </div>
        <div className="hr-meta">
          <span>
            {source === 'world' ? (
              <a
                href="https://www.arcgis.com/home/item.html?id=bc5d31b3d98340b29ef1402592cdb8df"
                target="_blank"
                rel="noreferrer"
              >
                Esri World Imagery ↗
              </a>
            ) : source === 'open' ? (
              'OpenAerialMap · partial coverage'
            ) : (
              <button onClick={() => configure(null)}>Edit XYZ service</button>
            )}
          </span>
          <span>
            {frame ? 'Sentinel-2 · ' + frame.date : 'Sentinel-2'}
            {prediction.provider ? ' · ' + prediction.provider : ''}
          </span>
        </div>
        <p>
          Drag the divider to compare. Click the image to recenter. Satellite and aerial mosaics vary in
          date, resolution and alignment. Verify changes before attributing them to the model.
        </p>
      </div>
    </dialog>
  )
}

export function CustomXYZ({ configure }) {
  const [error, fail] = useState('')
  function submit(e) {
    e.preventDefault()
    const data = new FormData(e.target)
    const url = data.get('url').trim(),
      credit = data.get('credit').trim()
    try {
      const href = new URL(url)
      if (
        href.protocol !== 'https:' ||
        href.password ||
        href.username ||
        !['{x}', '{y}', '{z}'].every((k) => url.includes(k)) ||
        !credit
      )
        throw Error()
      configure({ url, credit })
      fail('')
    } catch {
      fail('Use an HTTPS template with {z}, {x} and {y}, and provide attribution.')
    }
  }
  return (
    <form className="custom-xyz" onSubmit={submit}>
      <strong>Use your own XYZ tiles</strong>
      <p>
        Use a permitted Web Mercator imagery service that allows browser requests. The address stays in
        this dialog and is sent to the tile provider.
      </p>
      <label>
        Tile URL
        <input
          name="url"
          required
          autoComplete="off"
          placeholder="https://example.org/{z}/{x}/{y}.jpg"
        />
      </label>
      <label>
        Attribution
        <input name="credit" required maxLength={120} placeholder="Provider and license" />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="primary">Show imagery</button>
    </form>
  )
}
