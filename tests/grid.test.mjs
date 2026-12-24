import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registration } from '../src/registration.js'
import { makePatch } from '../src/geo.js'
import { S, W, H } from '../src/pixels.js'
import { findDifferences } from '../src/disagreement.js'
import {
  cameraView,
  navigate,
  startCamera,
  layerMatrix,
  mapFrame,
  mapTransform,
} from '../src/gridCamera.js'

const reg = registration(makePatch(23.0895, 72.5984))
const start = startCamera(reg, { x: 0.57, y: 0.46, z: 3.8 })
const screen = (w, h, c = start) => cameraView(reg, w, h, c)
const near = (x, y, tolerance = 1e-6) => assert.ok(Math.abs(x - y) < tolerance, x + ' vs ' + y)
function transform(css, x, y) {
  const [a, b, c, d, e, f] = css.slice(7, -1).split(',').map(Number)
  return [a * x + c * y + e, b * x + d * y + f]
}

test('Native, 4× and archived pixels use the same screen coordinates across layouts', () => {
  for (const [w, h] of [
    [186, 117],
    [356, 655],
    [1600, 800],
  ]) {
    const first = screen(w, h)
    const v = screen(w, h, navigate(first, 1.5, 10, 25, 13, 46))
    for (const scale of [1, S, 10]) {
      const matrix = layerMatrix(v, scale)
      const [x, y] = transform(matrix, W * 0.57 * scale, H * 0.46 * scale)
      near(x, w / 2 + 13 - 10 * 0.5)
      near(y, h / 2 + 46 - 25 * 0.5)
    }
  }
})

test('World and XYZ remain registered while the next native map level loads', () => {
  for (const world of [true, false]) {
    const old = screen(337, 236)
    const v = screen(400, 250, navigate(old, 1.42, 0, 0, 40, 13))
    for (const map of [mapFrame(old, world), mapFrame(v, world)]) {
      const css = mapTransform(v, map)
      const [x, y] = transform(
        css,
        map.w / 2 + (v.x - map.x) * map.size,
        map.h / 2 + (v.y - map.y) * map.size,
      )
      near(x, v.w / 2)
      near(y, v.h / 2)
      assert.ok(Number.isInteger(map.z) && map.z <= 19 && map.z >= (world ? 1 : 14))
      near(map.lon / 360 + 0.5, map.x)
      near(0.5 - Math.asinh(Math.tan((map.lat * Math.PI) / 180)) / (2 * Math.PI), map.y)
    }
  }
})

test('Fit includes all four corners and extreme panning stays inside the selected patch', () => {
  for (const [w, h] of [
    [310, 165],
    [384, 740],
    [1895, 420],
  ]) {
    const v = screen(w, h, { dx: 0.9, dy: -0.9, zoom: 0 })
    for (const x of [0, W])
      for (const y of [0, H]) {
        const [u, t] = transform(layerMatrix(v, 1), x, y)
        assert.ok(u >= -1e-6 && u <= w + 1e-6 && t >= -1e-6 && t <= h + 1e-6)
      }
    const zoomed = screen(w, h, navigate(screen(w, h), 100, 0, 0, 1e6, -1e6))
    assert.equal(zoomed.zoom, 16)
    const [a, b, c, d, e, f] = zoomed.matrix
    const det = a * d - b * c
    for (const x of [0, w])
      for (const y of [0, h]) {
        const u = (d * (x - e) - c * (y - f)) / det
        const t = (a * (y - f) - b * (x - e)) / det
        assert.ok(u >= -1e-6 && u <= W * S + 1e-6 && t >= -1e-6 && t <= H * S + 1e-6)
      }
  }
})

test('Disagreement isolates texture, ignores brightness and selects separated areas', () => {
  const a = new Uint8ClampedArray(W * H * S * S * 4).fill(80)
  const b = new Uint8ClampedArray(a.length).fill(130)
  assert.deepEqual(findDifferences([a, b]), [])
  for (const [x, y, v] of [
    [42, 18, 250],
    [50, 19, 210],
    [150, 122, 170],
  ])
    b[4 * S * (y * W * S + x)] = v
  const list = findDifferences([a, b])
  assert.equal(list.length, 2)
  near(list[0].x, 40 / W)
  near(list[0].y, 24 / H)
  near(list[1].x, 152 / W)
  near(list[1].y, 120 / H)
  assert.deepEqual(findDifferences([b, a], 1), list.slice(0, 1))
})
