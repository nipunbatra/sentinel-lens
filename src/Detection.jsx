import React, { useState, useEffect } from 'react'
import {
  DownloadSimple,
  ArrowUpRight,
  Crosshair,
  ArrowRight,
  ArrowsOut,
  X,
} from '@phosphor-icons/react'
import { matchCenters, methods, limits, parsePoints } from './pointScore.js'
import MapLayer from './MapLayer'
import './detection.css'

const root = './pilot/'
const protocol = 'https://github.com/nipunbatra/sentinel-lens/blob/main/DETECTION.md'
const query = new URLSearchParams(location.search)
const label = (n, word) => n + ' ' + word + (n !== 1 ? 's' : '')
const get = async (id) => {
  const r = await fetch(root + id + '.json')
  if (!r.ok) throw Error(id)
  return r.json()
}

// Visual context only. The chip centre is rounded and the map date is unknown.
// Keep the hosted map separate from the scored image data.
function KilnContext({ site }) {
  const el = React.useRef(null)
  const [w, resize] = useState(0)
  const [lat, lon] = site.source.replace('.png', '').split('_').map(Number)
  React.useLayoutEffect(() => {
    const observer = new ResizeObserver(() => resize(el.current.clientWidth))
    observer.observe(el.current)
    return () => observer.disconnect()
  }, [])
  const r = (lat * Math.PI) / 180
  const view = {
    w,
    h: w,
    x: lon / 360 + 0.5,
    y: 0.5 - Math.asinh(Math.tan(r)) / (2 * Math.PI),
    size: (w * 40075016.686 * Math.cos(r)) / site.width,
  }
  return (
    <div className="object-card">
      <div className="object-title">
        <strong>World Imagery</strong>
        <span>High-res</span>
      </div>
      <div ref={el} className="object-photo context-map">
        {w > 0 && <MapLayer source="world" view={view} />}
      </div>
      <div className="object-stats">Approximate area · Unscored</div>
    </div>
  )
}
function Points({ scene, points, score, labels, selected }) {
  return (
    <svg viewBox="0 0 1000 1000" aria-hidden="true">
      {labels &&
        scene.marks.map(([x, y], i) => {
          const j = score?.owners[i]
          return (
            <g key={i} stroke="white" strokeWidth={4} fill="none">
              {j >= 0 && <path d={'M' + x + ' ' + y + 'L' + points[j].join(' ')} strokeWidth={3} />}
              <circle cx={x} cy={y} r="17" />
              {selected === i && <circle cx={x} cy={y} r="32" stroke="#ffe567" strokeWidth="7" />}
            </g>
          )
        })}
      {points?.map(([x, y], i) =>
        score.prediction[i] >= 0 ? (
          <circle key={i} cx={x} cy={y} r={10} fill="#ccfa79" stroke="#142008" strokeWidth="3" />
        ) : (
          <path
            key={i}
            transform={'translate(' + x + ' ' + y + ')'}
            d="M-10 -10L10 10M10 -10L-10 10"
            stroke="#ff977c"
            strokeWidth="9"
            strokeLinecap="round"
          />
        ),
      )}
    </svg>
  )
}
function download(data) {
  const url = URL.createObjectURL(new Blob([data], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'sentinel-lens-detections.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
function Lab({ db }) {
  const [split, group] = useState(query.get('site')?.startsWith('yard') ? 'kilns' : 'kochi')
  const [id, set] = useState(query.get('site'))
  const [method, change] = useState(query.get('method') || 'opensr')
  const [vision, read] = useState(
    query.get('reader') === 'cues'
      ? 'cues'
      : query.get('reader') === 'flash' && split === 'kochi'
        ? 'flash'
        : 'qwen',
  )
  const [sensitivity, shift] = useState(() =>
    ['0', '2'].includes(query.get('tolerance')) ? Number(query.get('tolerance')) : 1,
  )
  const [spot, mark] = useState(() => Number(query.get('label')) - 1)
  const [overlay, toggle] = useState(true)
  const [zoom, focus] = useState(null)
  const [manual, edit] = useState('')
  const [trial, attempt] = useState(null)
  const [issue, warn] = useState('')
  const [testInput, pick] = useState('native')
  const { sites, readers } = db[split]
  const site = sites.find((s) => s.id === id) || sites[0]
  const tank = site.target === 'tank'
  const list = tank ? Object.keys(methods) : ['native', 'bicubic', 'plus']
  const sr =
    list.includes(method) && !['native', 'reference'].includes(method)
      ? method
      : tank
        ? 'opensr'
        : 'plus'
  const radius = limits[site.target][sensitivity]
  const reader = readers[vision] || readers.qwen
  const selected = Number.isInteger(spot) && site.marks[spot] ? spot : -1
  const panels = tank ? ['native', 'reference', sr] : ['native', 'bicubic', 'plus']
  const url = (k) => root + site.id + '-' + k + '.png'
  const getScore = (k) => {
    const points = reader.runs[site.id + '-' + k]?.points
    return { points, score: matchCenters(site, points, radius) }
  }
  const detail = site.marks.length
    ? label(site.marks.length, tank ? 'marked roof' : 'labelled kiln')
    : 'No ' + (tank ? 'white tanks marked' : 'kilns labelled')
  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('site', site.id)
    url.searchParams.set('method', sr)
    url.searchParams.set('reader', vision)
    url.searchParams.set('tolerance', sensitivity)
    if (selected >= 0) url.searchParams.set('label', selected + 1)
    else url.searchParams.delete('label')
    history.replaceState(null, '', url)
  }, [site.id, sr, vision, sensitivity, selected])
  useEffect(() => {
    attempt(null)
    edit('')
    warn('')
    pick('native')
    focus(null)
  }, [site.id])
  useEffect(() => {
    const close = (e) => {
      if (e.key === 'Escape') focus(null)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  function select(next) {
    mark(-1)
    group(next)
    set(null)
    change(next === 'kochi' ? 'opensr' : 'plus')
    read('qwen')
    shift(1)
  }
  function csv() {
    const rows = [
      [
        'site',
        'source',
        'reader',
        'variant',
        'method',
        'radius_m',
        'labels',
        'predictions',
        'matches',
        'misses',
        'extras',
        'points_xy_1000',
        'matched_label_ids_1_based',
      ],
    ]
    for (const { sites, readers } of Object.values(db))
      for (const s of sites)
        for (const [variant, r] of Object.entries(readers))
          for (const k in methods) {
            const points = r.runs[s.id + '-' + k]?.points
            if (!points) continue
            for (const rad of limits[s.target]) {
              const t = matchCenters(s, points, rad)
              rows.push([
                s.id,
                s.source,
                r.model,
                variant,
                k,
                rad,
                s.marks.length,
                points.length,
                t.hit,
                t.miss,
                t.extra,
                points.map((p) => p.join(' ')).join('|'),
                t.prediction.map((j) => (j < 0 ? '-' : j + 1)).join('|'),
              ])
            }
          }
    download(
      rows
        .map((r) => r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
        .join('\r\n'),
    )
  }
  function image(k, p, sc, draw) {
    return (
      <div className="object-photo">
        <img key={site.id + k} alt={site.title + ' · ' + methods[k]} src={url(k)} />
        {draw && <Points scene={site} points={p} score={sc} selected={selected} labels />}
      </div>
    )
  }
  function card(k) {
    const { points, score } = getScore(k)
    return (
      <div key={k} className="object-card">
        <div className="object-title">
          <strong>{methods[k]}</strong>
          <span>{k === 'native' ? '10 m' : k === 'reference' ? '1 m' : '4×'}</span>
        </div>
        <button aria-label={'Enlarge ' + methods[k]} onClick={() => focus(k)}>
          {image(k, points, score, overlay)}
          <ArrowsOut size={19} />
        </button>
        <div className="object-stats">
          {!score ? (
            reader.runs[site.id + '-' + k] ? (
              'Invalid reply · unscored'
            ) : (
              'Not evaluated'
            )
          ) : (
            <>
              <b>{score.hit} matched</b>
              <span>{score.miss} missed</span>
              <em>{score.extra} extra</em>
            </>
          )}
        </div>
      </div>
    )
  }
  const check = trial && matchCenters(site, trial, radius)
  return (
    <div className="object-lab">
      <header>
        <div className="shell">
          <a href="./" className="brand">
            <img src="./lens.svg" alt="" />
            Sentinel Lens
          </a>
          <nav>
            <a href="?example=tanks">Explorer</a>
            <a href="./lab/">Lab slides</a>
            <a href="./lab/watch.html">Watch 1 min</a>
            <a href={protocol}>Methods ↗</a>
          </nav>
        </div>
      </header>
      <main className="shell">
        <div className="obj-heading">
          <div>
            <h1>Detection lab</h1>
            <p>Does super-resolution help a vision-language model find individual objects?</p>
          </div>
          <button className="outline" onClick={csv}>
            <DownloadSimple size={16} />
            Export all scores
          </button>
        </div>
        <div className="obj-bar">
          <div className="obj-tabs">
            <button aria-pressed={tank} onClick={() => select('kochi')}>
              Tanks
            </button>
            <button aria-pressed={!tank} onClick={() => select('kilns')}>
              Brick kilns
            </button>
          </div>
          <select
            aria-label="Patch"
            value={site.id}
            onChange={(e) => {
              set(e.target.value)
              mark(-1)
            }}
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          {tank && (
            <select aria-label="Reconstruction" value={sr} onChange={(e) => change(e.target.value)}>
              {list.slice(2).map((k) => (
                <option key={k} value={k}>
                  {methods[k]}
                </option>
              ))}
            </select>
          )}
          <select
            aria-label="Vision model"
            value={vision}
            onChange={(e) => {
              read(e.target.value)
              edit('')
              attempt(null)
              warn('')
            }}
          >
            {Object.entries(readers).map(([k, r]) => (
              <option key={k} value={k}>
                {k === 'cues'
                  ? 'Qwen3.5-4B + cues'
                  : k === 'flash'
                    ? 'Gemini 3.8 Flash · subset'
                    : r.model.split('/').pop()}
              </option>
            ))}
          </select>
          <select
            aria-label="Matching radius"
            value={sensitivity}
            onChange={(e) => shift(+e.target.value)}
          >
            {limits[site.target].map((v, i) => (
              <option key={v} value={i}>
                {v} m radius
              </option>
            ))}
          </select>
          <button className="obj-trace" aria-pressed={overlay} onClick={() => toggle(!overlay)}>
            <Crosshair size={16} />
            {overlay ? 'Hide points' : 'Show points'}
          </button>
        </div>
        <div className="obj-info">
          <span>
            {tank ? 'Kochi · 200 m across' : 'SentinelKilnDB · 1.28 km across'} &nbsp; / &nbsp;{' '}
            {detail}
          </span>
          <span>
            {vision === 'flash'
              ? 'Partial trial · Missing runs are unscored'
              : vision === 'cues'
                ? 'Saved predictions · Prompt describes visual features'
                : 'Saved predictions · One image per request'}
          </span>
        </div>
        <div className={'obj-panes' + (!tank ? ' with-map' : '')}>
          {card('native')}
          {!tank && <KilnContext site={site} key={site.id} />}
          {panels.slice(1).map(card)}
        </div>
        <div className="obj-caption">
          <span>
            <b>○</b> Label <b>●</b> Matched point <b>×</b> Extra point
          </span>
          <span>
            {tank
              ? 'Sentinel-2 · 3 Feb 2018   /   © DigitalGlobe via OIN · 1 Feb 2018'
              : 'Map date unknown · Unregistered context only · Scores use chip annotations'}
          </span>
        </div>
        {site.marks.length > 0 && (
          <div className="obj-check">
            <label>
              Follow one {tank ? 'roof' : 'kiln'}
              <select
                aria-label="Track a label"
                value={selected}
                onChange={(e) => {
                  mark(+e.target.value)
                  toggle(true)
                }}
              >
                <option value={-1}>All labels</option>
                {site.marks.map(([, , type, d], i) => (
                  <option key={i} value={i}>
                    #{i + 1} · {tank ? '~' + d + ' m' : type}
                  </option>
                ))}
              </select>
            </label>
            {selected < 0 ? (
              <span>Select a label to see which inputs helped the model find it.</span>
            ) : (
              panels.map((k) => {
                const found = getScore(k).score?.owners[selected]
                return (
                  <span key={k}>
                    {methods[k]}{' '}
                    <b className={found >= 0 ? 'matched' : ''}>
                      {found === undefined ? 'unscored' : found >= 0 ? 'matched' : 'missed'}
                    </b>
                  </span>
                )
              })
            )}
          </div>
        )}
        <div className="obj-analysis">
          <div>
            <h2>What did the model find?</h2>
            <p>
              {tank
                ? 'The target is a white circular tank roof. A reference photo and each reconstruction went through the same model separately. The roof marks are provisional.'
                : 'The target is a brick kiln, regardless of type. This trial uses original SentinelKilnDB RGB chips and the centres of their annotated boxes. World Imagery shows the vicinity for visual inspection only. The dataset has no paired high-resolution photo. An unlabelled object may be a missed annotation.'}
            </p>
            <p>
              Each prediction can match one label within {radius} m. Change the radius to see which
              results depend on precise alignment. The counts come from saved model responses.
              Dashes indicate unscored replies or missing runs. Scoring runs in your browser.
            </p>
            <div className="obj-links">
              <a href={protocol}>
                Protocol and source files <ArrowUpRight />
              </a>
              <a href={tank ? '?lab=tanks' : './talk/#13'}>
                {tank ? 'Eight-date comparison' : 'Kiln gallery'} <ArrowRight />
              </a>
            </div>
          </div>
          <div>
            <table>
              <thead>
                <tr>
                  <th>Input</th>
                  <th>Points</th>
                  <th>Matches</th>
                  <th>Misses</th>
                  <th>Extra</th>
                </tr>
              </thead>
              <tbody>
                {list.map((k) => {
                  const { points, score } = getScore(k)
                  return (
                    <tr key={k} className={k === sr ? 'active' : ''}>
                      <td>
                        {tank && list.indexOf(k) > 1 ? (
                          <button onClick={() => change(k)}>{methods[k]} ↗</button>
                        ) : (
                          methods[k]
                        )}
                      </td>
                      <td>{points?.length ?? '–'}</td>
                      <td>{score?.hit ?? '–'}</td>
                      <td>{score?.miss ?? '–'}</td>
                      <td>{score?.extra ?? '–'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
        <section className="obj-try" id="try">
          <div>
            <h2>Try another model</h2>
            <p>
              Download one unmarked image at a time. Give each to a new chat with the same prompt.
              Paste the answer below to score it locally. Use an empty array for no detections.
            </p>
            <div className="obj-bar">
              <select
                aria-label="Trial image"
                value={testInput}
                onChange={(e) => {
                  pick(e.target.value)
                  edit('')
                  attempt(null)
                  warn('')
                }}
              >
                {list.map((k) => (
                  <option key={k} value={k}>
                    {methods[k]}
                  </option>
                ))}
              </select>
              <a download="input.png" href={url(testInput)}>
                Download input <DownloadSimple />
              </a>
            </div>
            <blockquote>{reader.prompt}</blockquote>
            <textarea
              aria-label="Model response"
              value={manual}
              onChange={(e) => {
                edit(e.target.value)
                attempt(null)
                warn('')
              }}
              placeholder='[{"point_2d":[240,380]}]'
            />
            <div className="obj-bar">
              <button
                className="outline"
                onClick={() => {
                  try {
                    attempt(parsePoints(manual))
                    warn('')
                  } catch {
                    warn('Use a JSON list of [x,y] points in the 0–1000 range.')
                  }
                }}
              >
                Score response
              </button>
              <span role="status">
                {issue ||
                  (check &&
                    check.hit + ' matched · ' + check.miss + ' missed · ' + check.extra + ' extra')}
              </span>
            </div>
          </div>
          {image(testInput, trial, check, !!check)}
        </section>
        <footer>
          Modified Copernicus Sentinel data ·{' '}
          {tank ? (
            <a href="https://creativecommons.org/licenses/by/4.0/">
              DigitalGlobe / OIN · CC BY 4.0
            </a>
          ) : (
            <a href="https://huggingface.co/datasets/SustainabilityLabIITGN/SentinelKilnDB">
              SentinelKilnDB · CC BY-NC 4.0
            </a>
          )}{' '}
          · {site.source}
        </footer>
      </main>
      {zoom && (
        <div
          className="obj-zoom"
          role="dialog"
          aria-modal="true"
          aria-label={methods[zoom]}
          onClick={() => focus(null)}
        >
          <button autoFocus aria-label="Close enlarged view">
            <X />
          </button>
          {card(zoom)}
        </div>
      )}
    </div>
  )
}
export default function Detection() {
  const [db, load] = useState(null)
  const [error, set] = useState(false)
  useEffect(() => {
    Promise.all(
      ['kochi', 'kilns'].map(async (k) => {
        const [sites, qwen] = await Promise.all([get(k), get(k + '-qwen')])
        const readers = { qwen, cues: await get(k + '-cues') }
        if (k === 'kochi') readers.flash = await get(k + '-flash')
        return [k, { sites, readers }]
      }),
    )
      .then((a) => load(Object.fromEntries(a)))
      .catch(() => set(true))
  }, [])
  return db ? (
    <Lab db={db} />
  ) : (
    <div className="map-wait">
      {error ? (
        <button onClick={() => location.reload()}>Study data unavailable · Retry</button>
      ) : (
        'Loading detection lab…'
      )}
    </div>
  )
}
