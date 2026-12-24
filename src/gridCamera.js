import { W, H, S } from './pixels.js'

// Track the center in normalized Web Mercator coordinates relative to the
// actual snapped patch center. All panes share this same continuous camera.
export function cameraView(reg, w, h, camera) {
  const [a, b, c, d] = reg.axes
  const det = a * d - b * c
  const ew = (Math.abs(d) * w + Math.abs(c) * h) / Math.abs(det)
  const ns = (Math.abs(b) * w + Math.abs(a) * h) / Math.abs(det)
  const fill = Math.max(ew / (W * S), ns / (H * S))
  const fit = Math.min(
    w / (Math.abs(a) * W * S + Math.abs(c) * H * S),
    h / (Math.abs(b) * W * S + Math.abs(d) * H * S),
  )
  const min = fit / fill
  const zoom = Math.max(min, Math.min(16, camera.zoom))
  const size = zoom * fill
  // Clamp in sensor coordinates so the selected patch cannot slide away.
  const bound = (n, max) => Math.min(Math.max(0, max), Math.max(n, Math.min(0, -max)))
  const u = bound((d * camera.dx - c * camera.dy) / det, (W * S - ew / size) / 2)
  const v = bound((a * camera.dy - b * camera.dx) / det, (H * S - ns / size) / 2)
  const dx = u * a + v * c,
    dy = u * b + v * d
  const matrix = reg.axes.map((n) => n * size)
  matrix.push(
    w / 2 - (dx + ((a * W + c * H) * S) / 2) * size,
    h / 2 - (dy + ((b * W + d * H) * S) / 2) * size,
  )
  return { w, h, zoom, min, size, x: reg.x + dx, y: reg.y + dy, dx, dy, matrix }
}

export function startCamera(reg, focus) {
  const u = ((focus?.x ?? 0.5) - 0.5) * W * S,
    v = ((focus?.y ?? 0.5) - 0.5) * H * S
  const [a, b, c, d] = reg.axes
  return { zoom: focus?.z ?? 1.35, dx: a * u + c * v, dy: b * u + d * v }
}

export function navigate(view, factor, anchorX = 0, anchorY = 0, moveX = 0, moveY = 0) {
  const zoom = Math.min(16, Math.max(view.min, view.zoom * factor))
  const ratio = view.zoom / zoom
  return {
    zoom,
    dx: view.dx + (anchorX * (1 - ratio) - moveX * ratio) / view.size,
    dy: view.dy + (anchorY * (1 - ratio) - moveY * ratio) / view.size,
  }
}

export function layerMatrix(view, scale) {
  return 'matrix(' + view.matrix.map((n, i) => (i < 4 ? (n * S) / scale : n)).join(',') + ')'
}

// Request native map zoom levels and use a display transform between them.
// OpenAerialMap serves a coverage index instead of imagery below zoom 14.
export function mapFrame(view, world) {
  const { w, h, x, y } = view
  const level = Math.log2(view.size / 256)
  const z = Math.min(19, world ? Math.max(1, Math.round(level)) : Math.max(14, Math.ceil(level)))
  const size = 256 * 2 ** z
  const scale = view.size / size
  return {
    z,
    size,
    x,
    y,
    w: Math.ceil(w / scale),
    h: Math.ceil(h / scale),
    lon: (x - Math.floor(x) - 0.5) * 360,
    lat: (Math.atan(Math.sinh((0.5 - y) * Math.PI * 2)) * 180) / Math.PI,
  }
}

export function mapTransform(view, map) {
  const scale = view.size / map.size
  const x = view.w / 2 + (map.x - view.x) * view.size - (map.w / 2) * scale
  const y = view.h / 2 + (map.y - view.y) * view.size - (map.h / 2) * scale
  return 'matrix(' + [scale, 0, 0, scale, x, y].join(',') + ')'
}
