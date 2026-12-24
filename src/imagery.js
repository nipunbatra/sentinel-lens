import { readRange } from './range.js'
import { W, H, N } from './pixels.js'
const collection = 'sentinel-2-c1-l2a'
const root = 'https://earth-search.aws.element84.com/v1'
export const itemUrl = (item) => root + '/collections/' + collection + '/items/' + item
const cache = new Map()
export const referenceDate = '2018-02-01'
export const hasReference = (site) => ['kochi', 'kuttanad'].includes(site.id)

export function bounds(site, asset, g = 10) {
  const [sx, , x, , , y] = asset['proj:transform']
  const left = (site.west - x) / g,
    top = (y - site.north) / g
  const right = left + (W * 10) / g,
    bottom = top + (H * 10) / g
  const [height, width] = asset['proj:shape']
  if (
    sx !== g ||
    asset['proj:transform'][4] !== -g ||
    !Number.isInteger(left) ||
    !Number.isInteger(top) ||
    left < 0 ||
    top < 0 ||
    right > width ||
    bottom > height
  )
    return null
  return [left, top, right, bottom]
}
export async function catalog(site, signal) {
  const d = 0.001
  const query = new URLSearchParams({
    collections: collection,
    bbox: [Math.max(-180, site.lon - d), site.lat - d, Math.min(180, site.lon + d), site.lat + d].join(
      ',',
    ),
    limit: 60,
  })
  const res = await fetch(root + '/search?' + query, { signal })
  if (!res.ok) throw Error('Catalog unavailable')
  const { features } = await res.json()
  const dates = new Map()
  for (const f of features) {
    const p = f.properties,
      cover = p['eo:cloud_cover'],
      date = p.datetime.slice(0, 10)
    if (
      p['proj:epsg'] !== site.epsg ||
      !Number.isFinite(cover) ||
      (!site.custom && cover > 40) ||
      !f.assets.scl ||
      !bounds(site, f.assets.scl, 20) ||
      !['red', 'green', 'blue'].every((b) => f.assets[b] && bounds(site, f.assets[b]))
    )
      continue
    if (!dates.has(date) || dates.get(date).tileCloud > cover)
      dates.set(date, { date, item: f.id, tileCloud: cover, assets: f.assets })
  }
  return [...dates.values()].sort((a, b) => a.date.localeCompare(b.date))
}
// Bind cancellation to every range request. GeoTIFF metadata reads do not
// always forward the top-level signal. Retry only the missing range.
async function band(asset, window, signal) {
  const { fromCustomClient } = await import('geotiff')
  const url = new URL(asset.href)
  if (url.protocol !== 'https:' || !url.host.endsWith('.amazonaws.com') || !window)
    throw Error('Invalid asset')
  const client = {
    url: url.href,
    request: ({ headers }) => readRange(url, headers, signal),
  }
  const tiff = await fromCustomClient(client, { blockSize: 16384, allowFullFile: false }, signal)
  const img = await tiff.getImage()
  const [data] = await img.readRasters({ window, signal })
  return data
}
async function reflectance(site, a, signal) {
  const r = a['raster:bands'][0]
  const data = await band(a, bounds(site, a), signal)
  if (data.length !== N || !r.scale) throw Error('Missing pixels')
  let missing = 0
  const values = Uint16Array.from(data, (x) => {
    if (x === r.nodata) missing++
    return Math.max(0, Math.min(10000, Math.round(10000 * (x * r.scale + (r.offset || 0)))))
  })
  if (missing > N * 0.001) throw Error('Incomplete imagery')
  return values
}
export async function withNir(site, frame, signal) {
  if (frame.cube.length === 4 * N) return frame.cube
  if (frame.rgbn) return frame.rgbn
  const cube = new Uint16Array(4 * N)
  cube.set(frame.cube)
  cube.set(await reflectance(site, frame.assets.nir, signal), 3 * N)
  frame.rgbn = cube
  return cube
}
async function remote(site, d, signal, auto, status) {
  const { assets } = d
  const scl = await band(assets.scl, bounds(site, assets.scl, 20), signal)
  let bad = 0
  for (const label of scl) {
    if (label < 2) throw Error('Incomplete coverage')
    if ([3, 8, 9, 10].includes(label)) bad++
  }
  const cloud = (100 * bad) / scl.length
  if (auto && cloud > 2) throw Error('Clouds')
  const cube = new Uint16Array(3 * N)
  let done = 0
  signal.throwIfAborted()
  status?.(done)
  await Promise.all(
    ['red', 'green', 'blue'].map(async (key, c) => {
      cube.set(await reflectance(site, assets[key], signal), N * c)
      if (!signal.aborted) status?.(++done)
    }),
  )
  return { ...d, cloud, live: true, cube }
}
export async function load(site, d, signal, auto = false, status) {
  const key = [site.id, d.item, !!d.assets].join('/')
  if (cache.has(key)) {
    const entry = cache.get(key)
    if (auto && entry.cloud > 2) throw Error('Clouds')
    return entry
  }
  let entry
  if (d.assets) {
    const pending = new AbortController()
    try {
      entry = await remote(site, d, AbortSignal.any([signal, pending.signal]), auto, status)
    } finally {
      pending.abort()
    }
  } else {
    const url = './scenes/' + site.id + '/' + d.item + '.bin'
    for (const timeout of [10000, 16000, 30000]) {
      signal.throwIfAborted()
      try {
        const r = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]) })
        if (!r.ok) throw Error('Snapshot unavailable')
        const cube = new Uint16Array(await r.arrayBuffer())
        if (cube.length !== 4 * N) throw Error('Invalid snapshot')
        entry = { ...d, cube, live: false }
        break
      } catch (error) {
        if (timeout === 30000 || signal.aborted) throw error
      }
    }
  }
  if (cache.size >= 18) cache.delete(cache.keys().next().value)
  cache.set(key, entry)
  return entry
}
