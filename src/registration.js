import proj4 from 'proj4'
import { W, H, S } from './pixels.js'

export const initialResolution = (2 * Math.PI * 6378137) / 256
const unit = Math.PI / 180

// Project the center and both image axes. The local affine transform captures
// meridian convergence and the different scales of UTM and Web Mercator.
export function registration(site) {
  const south = site.epsg >= 32700
  const grid = proj4(
    '+proj=utm +zone=' +
      (site.epsg % 100) +
      (south ? ' +south' : '') +
      ' +datum=WGS84 +units=m +no_defs',
  )
  const project = (u, v) => {
    const [lon, lat] = grid.inverse([site.west + 10 * (W / 2 + u), site.north - 10 * (H / 2 + v)])
    const x = lon + 360 * Math.round((site.lon - lon) / 360)
    return [x / 360 + 0.5, 0.5 - Math.asinh(Math.tan(lat * unit)) / (2 * Math.PI)]
  }
  const [x, y] = project(0, 0)
  const [u, v] = project(1, 0),
    [i, j] = project(0, 1)
  return { x, y, axes: [u - x, v - y, i - x, j - y].map((t) => t / S) }
}

export function viewport(reg, w, h, level = 0, offset = [0, 0]) {
  const [a, b, c, d] = reg.axes
  const fit = Math.ceil(
    Math.log2(Math.max(w / (W * S * Math.hypot(a, b)), h / (H * S * Math.hypot(c, d))) / 256),
  )
  const z = Math.min(19, Math.max(14, fit + level))
  const size = 256 * 2 ** z
  const x = reg.x + offset[0],
    y = reg.y + offset[1]
  const lon = 360 * (x - Math.floor(x) - 0.5),
    lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / unit
  const matrix = [a, b, c, d].map((t) => t * size)
  matrix.push(
    w / 2 - size * offset[0] - ((matrix[0] * W + matrix[2] * H) * S) / 2,
    h / 2 - size * offset[1] - ((matrix[1] * W + matrix[3] * H) * S) / 2,
  )
  return {
    x,
    y,
    z,
    size,
    lon,
    lat,
    matrix,
    w,
    h,
    res: (initialResolution * Math.cos(lat * unit)) / 2 ** z,
  }
}

export function xyzTiles({ x, y, w, h, z, size }) {
  const tiles = []
  const left = x * size - w / 2,
    top = y * size - h / 2,
    n = 2 ** z
  for (let j = Math.floor(top / 256); j < (top + h) / 256; j++) {
    for (let i = Math.floor(left / 256); i < (left + w) / 256; i++) {
      tiles.push({ z, x: (i + n) % n, y: j, left: 256 * i - left, top: 256 * j - top })
    }
  }
  return tiles
}
