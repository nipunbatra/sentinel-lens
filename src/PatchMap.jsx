import React, { useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BookmarkSimple,
  Crosshair,
  GlobeHemisphereWest,
  MagnifyingGlass,
  MapPin,
  X,
} from '@phosphor-icons/react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import ModelPicker from './ModelPicker'
import { makePatch, coordinates, parsePoint } from './geo'
import { registration } from './registration'
import { cameraView } from './gridCamera'
import MapLayer from './MapLayer'
import './map.css'

function fit(map, point) {
  const patch = makePatch(point.lat, point.lon)
  if (!patch) return
  const { x, y } = map.getSize()
  const zoom = map.getBoundsZoom(patch.corners, false, [x * 0.27, y * 0.29])
  map.setView([point.lat, point.lon], zoom, { animate: false, reset: true })
}

export default function PatchMap({ site, sites, model, close, run }) {
  const dialog = useRef(),
    canvas = useRef(),
    mapRef = useRef(),
    request = useRef()
  const [surface, show] = useState('world')
  const [selection, select] = useState(null)
  const [query, type] = useState('')
  const [results, list] = useState([])
  const [status, report] = useState('')
  const [tileError, warn] = useState(false)
  const [place, label] = useState(null)
  const [choice, pick] = useState(model)
  const input = useRef()
  useLayoutEffect(() => {
    dialog.current.showModal()
    const map = L.map(canvas.current, {
      attributionControl: true,
      trackResize: false,
      zoomControl: false,
      minZoom: 2,
      maxZoom: 19,
      zoomAnimation: false,
      scrollWheelZoom: 'center',
      touchZoom: 'center',
      zoomSnap: 0.25,
      worldCopyJump: true,
    })
    mapRef.current = map
    map.attributionControl.setPrefix(false)
    L.control.zoom({ position: 'bottomleft' }).addTo(map)
    function update() {
      const { lat, lng } = map.getCenter()
      const lon = lng >= -180 && lng <= 180 ? lng : L.Util.wrapNum(lng, [-180, 180], true)
      const patch = makePatch(+lat.toFixed(8), +lon.toFixed(8))
      const outline = patch?.corners
        .map(([a, b]) => {
          const p = map.latLngToContainerPoint([a, b + lng - lon])
          return p.x + ',' + p.y
        })
        .join(' ')
      const size = 256 * 2 ** map.getZoom()
      const center = map.project(map.getCenter())
      const extent = map.getSize()
      select({
        patch,
        outline,
        view: { x: center.x / size, y: center.y / size, size, w: extent.x, h: extent.y },
      })
    }
    map.on('move resize', update)
    map.on('click', (event) => {
      const { lat, lng } = event.latlng.wrap()
      const point = { lat, lon: lng }
      if (map.getZoom() < 10 && makePatch(lat, lng)) fit(map, point)
      else map.panTo(event.latlng, { animate: false })
    })
    if (site.z) map.setView([site.lat, site.lon], site.z, { animate: false })
    else fit(map, site)
    update()
    // Leaflet rounds offsets to display pixels. Restore the geographic center
    // so a keyboard, rotation or window resize never changes the patch.
    const resize = new ResizeObserver(() => {
      const center = map.getCenter()
      map.invalidateSize({ pan: false })
      map.setView(center, map.getZoom(), { animate: false, reset: true })
    })
    resize.observe(canvas.current)
    return () => {
      resize.disconnect()
      map.remove()
      request.current?.abort()
    }
  }, [site])
  useLayoutEffect(() => {
    if (surface !== 'streets') return
    const map = mapRef.current
    const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
    })
      .on('tileerror', () => warn(true))
      .on('tileload', () => warn(false))
      .addTo(map)
    return () => {
      layer.remove()
      warn(false)
    }
  }, [surface, site])
  const patch = selection?.patch
  function submit() {
    const { view } = selection
    const reg = registration(patch)
    const base = cameraView(reg, view.w, view.h, { zoom: 1, dx: 0, dy: 0 })
    const dx = view.x - reg.x
    const camera = {
      dx: dx - Math.round(dx),
      dy: view.y - reg.y,
      zoom: Math.max(1.15, Math.min(12, view.size / base.size)),
    }
    // Attach the dated reference and preview only for an identical pixel grid.
    const study = sites.find(
      (s) => s.epsg === patch.epsg && s.west === patch.west && s.north === patch.north,
    )
    run(
      study ? { ...study, camera } : { ...patch, camera, name: nearby ? place.name : patch.name },
      choice,
    )
  }
  function clear() {
    request.current?.abort()
    type('')
    list([])
    report('')
  }
  function move(point) {
    clear()
    label(point.name ? point : null)
    fit(mapRef.current, point)
    input.current.blur()
  }
  async function search(e) {
    e.preventDefault()
    const text = query.trim()
    if (!text) return
    const point = parsePoint(text)
    if (point) return move(point)
    if (/^[\d.,+\s°-]+$/.test(text))
      return report('Enter latitude from −80 to below 84, then longitude from −180 to 180.')
    if (text.length < 2) return report('Type at least two letters.')
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    list([])
    report('Finding places…')
    try {
      const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
      url.search = new URLSearchParams({ name: text, count: 6, language: 'en' })
      const res = await fetch(url, {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
      })
      if (!res.ok) throw Error()
      const data = await res.json()
      if (controller.signal.aborted) return
      const matches = (data.results || []).filter((r) => r.latitude >= -80 && r.latitude < 84)
      list(matches)
      report(matches.length ? '' : 'No matches. Try a nearby town or enter coordinates.')
    } catch {
      if (!controller.signal.aborted)
        report('Place search unavailable. Enter coordinates or move the map.')
    }
  }
  const nearby =
    place && patch && L.latLng(place.lat, place.lon).distanceTo([patch.lat, patch.lon]) < 1800
  return (
    <dialog
      className="patch-dialog"
      ref={dialog}
      onCancel={close}
      aria-label="Select a patch"
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div>
        <div className="map-heading">
          <div>
            <h2>Select a patch</h2>
            <p>Drag or click to center the frame. Zoom in to inspect a feature before you run.</p>
          </div>
          <button className="icon" aria-label="Close map" onClick={close}>
            <X />
          </button>
        </div>
        <div className="map-search-row">
          <form className="map-search" onSubmit={search}>
            <MagnifyingGlass size={19} />
            <input
              ref={input}
              aria-label="Place or coordinates"
              placeholder="Place or lat, lon"
              enterKeyHint="search"
              autoComplete="off"
              maxLength={140}
              value={query}
              onChange={(e) => {
                clear()
                type(e.target.value)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && query) {
                  e.preventDefault()
                  clear()
                }
              }}
            />
            {query && (
              <button type="button" onClick={clear} aria-label="Clear search">
                <X />
              </button>
            )}
            <button type="submit">Search</button>
            {(results.length > 0 || status) && (
              <div className="map-results" role="status">
                {status && <p>{status}</p>}
                {results.map((r) => (
                  <button
                    type="button"
                    key={r.id}
                    onClick={() => move({ lat: r.latitude, lon: r.longitude, name: r.name })}
                  >
                    <MapPin size={16} />
                    <span>
                      <strong>{r.name}</strong> {[r.admin1, r.country].filter(Boolean).join(', ')}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </form>
          <label className="outline map-sites" title="Jump to a study site">
            <BookmarkSimple size={19} />
            <span>Study sites</span>
            <select
              value=""
              aria-label="Jump to study site"
              onChange={(e) => move(sites.find((s) => s.id === e.target.value))}
            >
              <option value="" disabled>
                Choose a study site
              </option>
              {sites.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name} · {s.target}
                </option>
              ))}
            </select>
          </label>
          <button
            className="outline"
            title="World view"
            aria-label="World view"
            onClick={() => mapRef.current.setZoom(2)}
          >
            <GlobeHemisphereWest size={20} />
          </button>
          <button
            className="outline"
            title="Fit patch"
            aria-label="Fit patch"
            disabled={!patch}
            onClick={() => fit(mapRef.current, patch)}
          >
            <Crosshair size={20} />
            <span>Fit patch</span>
          </button>
        </div>
        <div className={'map-stage ' + surface}>
          {selection && surface === 'world' && <MapLayer view={selection.view} source="world" />}
          <div className="map-switch">
            <button aria-pressed={surface === 'world'} onClick={() => show('world')}>
              World Imagery
            </button>
            <button aria-pressed={surface === 'streets'} onClick={() => show('streets')}>
              Streets
            </button>
          </div>
          <div ref={canvas} className="patch-map" aria-label="Patch map" />
          {patch && (
            <>
              <svg className="map-window" width="100%" height="100%" aria-hidden="true">
                <path
                  d={'M-1 -1H10000V10000H-1Z M' + selection.outline + ' Z'}
                  fillRule="evenodd"
                  fill="#101714"
                  fillOpacity=".48"
                />
                <polygon points={selection.outline} fill="none" stroke="#17311c" strokeWidth="5" />
                <polygon
                  points={selection.outline}
                  fill="none"
                  stroke="var(--highlight)"
                  strokeWidth="3"
                />
              </svg>
              <Crosshair className="map-center" size={25} weight="bold" />
            </>
          )}
          {tileError && (
            <div className="tile-error">Map tiles unavailable. You can still enter coordinates.</div>
          )}
        </div>
        <div className="map-credit">
          <span>
            Fixed patch · 2.88 × 1.92 km
            {surface === 'world' && (
              <>
                {' '}
                ·{' '}
                <a
                  target="_blank"
                  rel="noreferrer"
                  href="https://www.arcgis.com/home/item.html?id=bc5d31b3d98340b29ef1402592cdb8df"
                >
                  Esri World Imagery
                </a>
              </>
            )}
          </span>
          <span>
            Search by{' '}
            <a href="https://open-meteo.com/en/docs/geocoding-api" rel="noreferrer" target="_blank">
              Open-Meteo / GeoNames
            </a>
          </span>
        </div>
        <div className="map-controls">
          <div className="patch-center">
            <strong>{patch ? (nearby ? place.name : 'Patch center') : 'Outside the UTM grid'}</strong>
            <span>{patch ? coordinates(patch) : 'Move between 80° S and 84° N'}</span>
          </div>
          <ModelPicker model={choice} setModel={pick} label="Patch model" />
          <button className="primary" disabled={!patch || !!query.trim()} onClick={submit}>
            Run on patch <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </dialog>
  )
}
