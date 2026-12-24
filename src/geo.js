import proj4 from 'proj4'
import { W, H } from './pixels.js'

export function coordinates({ lat, lon }) {
  return (
    Math.abs(lat).toFixed(4) +
    '° ' +
    (lat < 0 ? 'S' : 'N') +
    ', ' +
    Math.abs(lon).toFixed(4) +
    '° ' +
    (lon < 0 ? 'W' : 'E')
  )
}

export function parsePoint(text) {
  const parts = text.trim().split(/\s*,\s*|\s+/)
  if (parts.length !== 2 || !parts.every((p) => /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(p))) return null
  const [lat, lon] = parts.map(Number)
  return valid(lat, lon) ? { lat, lon } : null
}

const valid = (lat, lon) =>
  Number.isFinite(lat) && Number.isFinite(lon) && lat >= -80 && lat < 84 && lon >= -180 && lon <= 180

// Sentinel granules use the MGRS grid, including Norway and Svalbard exceptions.
function utmZone(lat, lon) {
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) return 32
  if (lat >= 72 && lon >= 0 && lon < 42) return lon < 9 ? 31 : lon < 21 ? 33 : lon < 33 ? 35 : 37
  return Math.min(60, Math.floor((lon + 180) / 6) + 1)
}

export function makePatch(lat, lon) {
  if (!valid(lat, lon)) return null
  const zone = utmZone(lat, lon)
  const epsg = (lat < 0 ? 32700 : 32600) + zone
  const grid = proj4(
    '+proj=utm +zone=' + zone + (lat < 0 ? ' +south' : '') + ' +datum=WGS84 +units=m +no_defs',
  )
  const [x, y] = grid.forward([lon, lat])
  // Align to both the 10 m bands and the 20 m scene classification layer.
  const west = Math.round(x / 20) * 20 - W * 5
  const north = Math.round(y / 20) * 20 + H * 5
  const east = west + W * 10,
    south = north - H * 10
  const corners = [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ].map((point) => {
    const [lng, lat] = grid.inverse(point)
    return [lat, lng + 360 * Math.round((lon - lng) / 360)]
  })
  return {
    id: ['patch', epsg, west, north].join('-'),
    custom: true,
    dates: [],
    name: 'Map patch',
    lat,
    lon,
    west,
    north,
    epsg,
    corners,
    target: 'Inspect this patch',
    note: 'Try different models on this acquisition. Flag features that disappear, merge or change shape.',
  }
}
