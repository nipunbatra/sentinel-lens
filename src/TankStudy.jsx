import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  DownloadSimple,
  Minus,
  Plus,
  Crosshair,
  CaretDown,
} from '@phosphor-icons/react'
import { infer } from './useScene'
import { SIDE, OUT, frames, modes, indices, studyInput, rgba, pairs, scores, summary } from './tanks'
import './tankStudy.css'

const base = './kochistudy/'
const names = {
  reference: 'DigitalGlobe',
  source: 'Sentinel-2',
  satlas1: 'Satlas · 1 date',
  satlas4: 'Satlas · 4 dates',
  satlas8: 'Satlas · 8 dates',
  highres8: 'HighResNet · 8 dates',
}
const variant = (id, mode) => (frames[id] > 1 ? mode : 'stack')
const key = (id, mode) => id + '-' + variant(id, mode)
const date = (iso) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })

async function get(file, signal) {
  const r = await fetch(base + file, { signal: AbortSignal.any([signal, AbortSignal.timeout(40000)]) })
  if (!r.ok) throw Error(file)
  return file.endsWith('.json')
    ? r.json()
    : file.endsWith('.rgb')
      ? new Uint8Array(await r.arrayBuffer())
      : createImageBitmap(await r.blob())
}
function useStudy(revision) {
  const [data, set] = useState(null)
  const [layers, show] = useState({})
  const [status, update] = useState({})
  const [error, fail] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    fail(false)
    async function run() {
      const [geometry, records, stack, ref] = await Promise.all(
        ['geometry.json', 'sources.json', 'l1c.rgb', 'reference.png'].map((f) => get(f, signal)),
      )
      if (signal.aborted) return
      const lines = pairs(geometry.referenceCenters)
      const canvas = document.createElement('canvas')
      const w = (canvas.width = canvas.height = ref.width)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(ref, 0, 0)
      ref.close()
      const reference = ctx.getImageData(0, 0, w, w).data
      const input = rgba(studyInput(stack, 'satlas1', 'stack'), SIDE)
      set({ geometry, records, lines, stack })
      function publish(id, mode, pixels, side, meta = {}) {
        const result = scores(pixels, side, lines)
        show((s) => ({ ...s, [key(id, mode)]: { pixels, side, result, id, mode, ...meta } }))
      }
      publish('reference', 'stack', reference, w)
      publish('source', 'stack', input, SIDE)
      for (const id of ['satlas1', 'satlas4', 'satlas8', 'highres8']) {
        for (const mode of frames[id] === 1 ? ['stack'] : Object.keys(modes)) {
          if (signal.aborted) return
          const k = key(id, mode)
          if (layers[k]) continue
          const stage = (text) => {
            if (!signal.aborted) update((s) => ({ ...s, [k]: text }))
          }
          try {
            stage('Preparing…')
            const { pixels, ms, provider } = await infer(id, stack, signal, stage, mode)
            if (signal.aborted) return
            publish(id, mode, pixels, OUT, { ms, provider })
          } catch {
            if (!signal.aborted) {
              stage('Unavailable')
              fail(true)
              break
            }
          }
        }
      }
    }
    run().catch(() => {
      if (!signal.aborted) fail(true)
    })
    return () => controller.abort()
  }, [revision])
  return { data, layers, status, error }
}

function exportData(data, layers) {
  const rows = [
    [
      'layer',
      'condition',
      'source_dates',
      'engine',
      'pair',
      'center_distance_m',
      'dip_fraction',
      'cut_fraction',
      'pass',
      'shifted_min',
      'shifted_max',
    ],
  ]
  for (const { id, mode, provider, result } of Object.values(layers)) {
    const dates =
      id === 'reference'
        ? ['2018-02-01']
        : indices(id === 'source' ? 'satlas1' : id, mode).map((i) => data.records[i].date)
    result.forEach(({ value, shifts }, i) => {
      const { a, b, id: pair } = data.lines[i]
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1]) * data.geometry.metersPerPixel
      for (const cut of [0.05, 0.1, 0.15])
        rows.push([
          id,
          mode,
          dates.join('|'),
          provider || 'observed',
          pair,
          distance.toFixed(2),
          value.toFixed(6),
          cut,
          Number(value >= cut),
          Math.min(...shifts).toFixed(6),
          Math.max(...shifts).toFixed(6),
        ])
    })
  }
  const url = URL.createObjectURL(
    new Blob([rows.map((r) => r.join(',')).join('\r\n')], { type: 'text/csv' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'kochi-tank-gaps.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const origin = { x: 96, y: 94, w: 104 }
function constrain({ x, y, w }) {
  const bound = (v, d) => Math.max(d, Math.min(OUT - d, v))
  w = Math.max(35, Math.min(OUT, w))
  return { w, x: bound(x, w / 2), y: bound(y, w / 3) }
}
function Tile({ id, data, layer, status, view, setView, marks, cut, highlight }) {
  const ref = useRef(),
    start = useRef()
  const { w, x, y } = view,
    h = (w * 2) / 3
  const left = x - w / 2,
    top = y - h / 2
  useLayoutEffect(() => {
    if (layer)
      ref.current
        .getContext('2d')
        .putImageData(new ImageData(layer.pixels, layer.side, layer.side), 0, 0)
  }, [layer])
  const stat = layer && summary(layer.result, cut)
  const info =
    id === 'source' ? '3 Feb 2018' : id === 'reference' ? '1 Feb 2018' : layer?.provider || '4×'
  const selected = highlight === null ? null : data?.lines[highlight]
  return (
    <section className="tank-cell" data-model={id}>
      <div className="tank-heading">
        <strong>{names[id]}</strong>
        <small>{info}</small>
      </div>
      <div
        className="tank-viewport"
        style={{ touchAction: w < origin.w ? 'none' : 'pan-y' }}
        onDoubleClick={() => setView(w < origin.w ? origin : constrain({ ...view, w: w / 1.75 }))}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          start.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view }
        }}
        onPointerMove={(e) => {
          const from = start.current
          if (!from || from.id !== e.pointerId) return
          const scale = from.view.w / e.currentTarget.clientWidth
          setView(
            constrain({
              w: from.view.w,
              x: from.view.x - (e.clientX - from.x) * scale,
              y: from.view.y - (e.clientY - from.y) * scale,
            }),
          )
        }}
        onLostPointerCapture={() => (start.current = null)}
      >
        {layer ? (
          <>
            <canvas
              ref={ref}
              width={layer.side}
              height={layer.side}
              aria-label={names[id]}
              style={{
                width: (OUT / w) * 100 + '%',
                height: (OUT / h) * 100 + '%',
                left: (-left / w) * 100 + '%',
                top: (-top / h) * 100 + '%',
                imageRendering: id === 'source' ? 'pixelated' : 'auto',
              }}
            />
            {(marks || selected) && (
              <svg viewBox={[left, top, w, h].join(' ')} preserveAspectRatio="none">
                {marks &&
                  data.geometry.referenceCenters
                    .flat()
                    .map(([cx, cy], i) => (
                      <circle
                        key={i}
                        cx={cx}
                        cy={cy}
                        r={(0.55 * w) / 104}
                        fill="white"
                        stroke="#000b"
                        strokeWidth={(0.2 * w) / 104}
                      />
                    ))}
                {data.lines.map((p, i) => {
                  if (!marks && i !== highlight) return null
                  const ok = layer.result[i].value >= cut
                  const r = ((i === highlight ? 2.4 : 1.13) * w) / 104
                  return (
                    <g key={p.id} transform={'translate(' + p.x + ' ' + p.y + ')'}>
                      <circle
                        r={r}
                        stroke="#121410"
                        strokeWidth={(0.42 * w) / 104}
                        fill={ok ? '#cafa6c' : '#ff997d'}
                      />
                      {!ok && (
                        <path
                          d={'M-' + r * 0.58 + ' 0H' + r * 0.58}
                          stroke="#191717"
                          strokeWidth={(0.38 * w) / 104}
                        />
                      )}
                      {i === highlight && (
                        <circle r={r * 1.45} fill="none" stroke="white" strokeWidth={(0.44 * w) / 104} />
                      )}
                    </g>
                  )
                })}
              </svg>
            )}
            {id === 'reference' && (
              <div className="tank-meter">
                <span
                  style={{ width: ((w < 55 ? 10 : 25) / data.geometry.metersPerPixel / w) * 100 + '%' }}
                >
                  {w < 55 ? 10 : 25} m
                </span>
              </div>
            )}
          </>
        ) : (
          <span className="tank-wait">{status || 'Queued'}</span>
        )}
      </div>
      <div className="tank-score">
        <span>
          {layer ? (
            <>
              <b>{stat.hits}</b> / 16 gaps
            </>
          ) : (
            'Waiting for model'
          )}
        </span>
        <div className="tank-bars" aria-hidden="true">
          {data?.lines.map((p, i) => (
            <i
              key={i}
              className={
                (layer ? (layer.result[i].value >= cut ? 'yes' : 'no') : '') +
                (i === highlight ? ' chosen' : '')
              }
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export default function TankStudy() {
  const [revision, retry] = useState(0)
  const { data, layers, status, error } = useStudy(revision)
  const [mode, change] = useState('stack')
  const [view, setView] = useState(origin)
  const [cut, threshold] = useState(0.1)
  const [marks, toggle] = useState(false)
  const [highlight, select] = useState(null)
  const count = Object.keys(layers).length
  const complete = count === 12
  function zoom(factor) {
    setView((v) => constrain({ ...v, w: v.w * factor }))
  }
  const active = Object.entries(status).find(([k]) => !layers[k] && status[k] !== 'Unavailable')
  const inspected = highlight === null ? null : data?.lines[highlight]
  return (
    <div className="tank-study">
      <header>
        <div className="shell">
          <a className="brand" href="./">
            <img src="./lens.svg" alt="" />
            Sentinel Lens
          </a>
          <nav>
            <a href="?example=tanks&grid=1">
              <ArrowLeft size={16} />
              Original grid
            </a>
            <a href="#methods">Methods</a>
            <a href="./talk/">Slides ↗</a>
            <a href="https://github.com/nipunbatra/sentinel-lens/blob/main/STUDY.md">Study plan ↗</a>
          </nav>
        </div>
      </header>
      <div className="tank-body shell">
        <div className="tank-intro">
          <div>
            <h1>Can we separate the tanks in Kochi?</h1>
            <p>21 reference roofs · 16 gaps along five rows · Willingdon Island, Kerala</p>
          </div>
          <button
            className="outline"
            disabled={!complete}
            title={
              complete ? 'Download all conditions and thresholds' : 'Available when all runs finish'
            }
            onClick={() => exportData(data, layers)}
          >
            <DownloadSimple size={17} />
            Export CSV
          </button>
        </div>
        <div className="tank-panel">
          <div className="tank-modes">
            {Object.entries(modes).map(([id, label]) => (
              <button key={id} aria-pressed={mode === id} onClick={() => change(id)}>
                {label}
              </button>
            ))}
          </div>
          <label className="tank-cut">
            Contrast <b>{Math.round(cut * 100)}%</b>
            <CaretDown />
            <select aria-label="Gap contrast" value={cut} onChange={(e) => threshold(+e.target.value)}>
              <option value="0.05">5%</option>
              <option value="0.1">10%</option>
              <option value="0.15">15%</option>
            </select>
          </label>
          <button className="tank-marks" aria-pressed={marks} onClick={() => toggle(!marks)}>
            <Crosshair size={17} />
            {marks ? 'Hide gaps' : 'Show gaps'}
          </button>
          <div className="tank-zoom">
            <button aria-label="Zoom out" disabled={view.w >= OUT} onClick={() => zoom(1.35)}>
              <Minus />
            </button>
            <button onClick={() => setView(origin)} title="Reset view">
              {Math.round((origin.w / view.w) * 100)}%
            </button>
            <button aria-label="Zoom in" disabled={view.w <= 35} onClick={() => zoom(1 / 1.35)}>
              <Plus />
            </button>
          </div>
        </div>
        <div className="tank-context" role="status">
          <span>
            {mode === 'stack'
              ? 'The four- and eight-date models combine different Sentinel-2 passes.'
              : mode === 'repeat'
                ? 'Control run with the same 3 February image in every input slot.'
                : 'Control run with the same acquisitions in reverse order.'}
          </span>
          {error ? (
            <button onClick={() => retry((n) => n + 1)}>Some data failed to load · Retry</button>
          ) : complete ? (
            <span className="done">10 runs complete</span>
          ) : (
            <span>{active ? names[active[0].split('-')[0]] + ' · ' + active[1] : 'Loading study…'}</span>
          )}
        </div>
        <div className="tank-matrix">
          {Object.keys(names).map((id) => (
            <Tile
              key={id}
              {...{ id, data, cut, marks, highlight, view, setView }}
              layer={layers[key(id, mode)]}
              status={status[key(id, mode)]}
            />
          ))}
        </div>
        <div className="tank-caption">
          <span>
            <i className="yes" />
            Dip meets cutoff <i className="no" />
            Below cutoff
          </span>
          <span>Drag any image to pan. The bars follow the reference rows.</span>
          <span>© DigitalGlobe / OIN · CC BY 4.0 · Modified Copernicus Sentinel data</span>
        </div>
        <section className="tank-inspect">
          <div>
            <h2>Inspect a gap</h2>
            <p>
              {inspected
                ? 'Gap ' +
                  inspected.id +
                  ' · ' +
                  (
                    Math.hypot(inspected.a[0] - inspected.b[0], inspected.a[1] - inspected.b[1]) *
                    data.geometry.metersPerPixel
                  ).toFixed(1) +
                  ' m between centres'
                : 'Select a pair to locate it in every panel.'}
            </p>
          </div>
          <div>
            {data?.lines.map((p, i) => (
              <button
                key={i}
                aria-pressed={highlight === i}
                onClick={() => {
                  if (highlight === i) {
                    select(null)
                    setView(origin)
                  } else {
                    select(i)
                    setView({ ...origin, x: p.x, y: p.y, w: 60 })
                  }
                }}
              >
                {p.id}
              </button>
            ))}
          </div>
        </section>
        <section className="tank-detail" id="methods">
          <div>
            <h2>What counts as a gap?</h2>
            <p>
              Each pair joins two neighbouring roof centres marked in the independent image. The test
              looks for a dip in brightness between them. At 10%, the dip must be at least 25.5 grey
              levels below the darker centre on a 0–255 scale. Changing contrast changes the test, never
              the prediction.
            </p>
            <p>
              A gap can be caused by a shadow or invented texture. A miss can reflect misalignment. These
              scores measure separation along known lines. They cannot establish the number of tanks,
              roof shape or detection accuracy.
            </p>
            <p>
              Use the controls to test whether a result depends on new observations or their order. The
              single-date model stays fixed. The shift range moves all test lines together by up to one
              output pixel on each axis.
            </p>
          </div>
          <div>
            <h2>How sensitive is the result?</h2>
            <table>
              <thead>
                <tr>
                  <th>Layer</th>
                  <th>5%</th>
                  <th>10%</th>
                  <th>15%</th>
                  <th>Shift at {Math.round(cut * 100)}%</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(names).map(([id, title]) => {
                  const l = layers[key(id, mode)]
                  const range = l && summary(l.result, cut)
                  return (
                    <tr key={id}>
                      <td>{title}</td>
                      {[0.05, 0.1, 0.15].map((t) => (
                        <td key={t} className={t === cut ? 'chosen' : ''}>
                          {l ? summary(l.result, t).hits : '–'}
                        </td>
                      ))}
                      <td>{l ? range.min + '–' + range.max : '–'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
        <section className="tank-sources">
          <h2>Eight Sentinel-2 passes</h2>
          <p>
            The input stack is fixed for reproducibility. The first four tiles form the four-date input.
            The independent image was captured on 1 February 2018. It never enters the models.
          </p>
          <div className="tank-dates">
            {data?.records.map((d, i) => (
              <a key={d.date} href={d.url} title="Original ESA Level-1C JP2 · large file">
                <Pass index={i} stack={data.stack} />
                <span>
                  {date(d.date)} {d.date.slice(0, 4)} ↗
                </span>
              </a>
            ))}
          </div>
          <p>
            These <a href="https://github.com/allenai/satlas-super-resolution">Allen AI models</a> were
            trained on US S2-NAIP imagery. Their inputs use the authors’ Level-1C true-colour format. The
            main explorer uses Level-2A reflectance. The 4× output grid here is about 2.35 m at Kochi.
            Fine details remain estimates.
          </p>
          <p>
            Model inference runs on your device. First use downloads about 105 MB of models plus the
            runtime. <a href="./kochistudy/sources.json">Source manifest</a> ·{' '}
            <a href="https://github.com/nipunbatra/sentinel-lens/blob/main/STUDY.md">
              Object and geography study plan <ArrowRight />
            </a>
          </p>
        </section>
      </div>
    </div>
  )
}
function Pass({ stack, index }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const v = stack.subarray(index * 3 * SIDE * SIDE, (index + 1) * 3 * SIDE * SIDE)
    const pixels = rgba(
      Float32Array.from(v, (n) => n / 255),
      SIDE,
    )
    ref.current.getContext('2d').putImageData(new ImageData(pixels, SIDE, SIDE), 0, 0)
  }, [stack, index])
  return <canvas ref={ref} width={SIDE} height={SIDE} />
}
