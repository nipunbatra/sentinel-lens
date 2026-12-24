import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makePatch } from '../src/geo.js'
import { registration, viewport, xyzTiles, initialResolution } from '../src/registration.js'
import { tiled } from '../src/tiles.js'
import { N, W, H, S, backProject, inputFor } from '../src/pixels.js'
import { downloadGraph } from '../src/weights.js'

test('Web Mercator registration matches PROJ at center and corners in three zones', () => {
  const meters = initialResolution * 256
  for (const [lat, lon, mx, my, x0, y0, x1, y1] of [
    [9.9681, 76.2582, 8489027.022, 1115276.421, 8487568.533, 1116263.147, 8490485.429, 1114289.673],
    [
      -33.8688, 151.2093, 16832531.718, -4011208.552, 16830819.699, -4010017.92, 16834244.097,
      -4012399.062,
    ],
    [40.7128, -74.006, -8238309.274, 4970083.478, -8240192.74, 4971374.861, -8236426.308, 4968791.906],
  ]) {
    const reg = registration(makePatch(lat, lon))
    assert.ok(Math.abs((reg.x - 0.5) * meters - mx) < 0.01)
    assert.ok(Math.abs((0.5 - reg.y) * meters - my) < 0.01)
    const {
      matrix: [a, b, c, d, e, f],
      size,
    } = viewport(reg, 920, 620, 1)
    for (const [u, v, x, y] of [
      [0, 0, x0, y0],
      [W * S, H * S, x1, y1],
    ]) {
      assert.ok(Math.abs(((a * u + c * v + e - 460) * meters) / size + mx - x) < 0.5)
      assert.ok(Math.abs(my - ((b * u + d * v + f - 310) * meters) / size - y) < 0.5)
    }
  }
})
test('XYZ covers viewport and wraps the dateline at imagery zoom levels', () => {
  const reg = registration(makePatch(0, 180))
  const view = viewport(reg, 1000, 600, -1)
  const tiles = xyzTiles(view)
  assert.ok(tiles.some((t) => t.x === 0) && tiles.some((t) => t.x === 2 ** view.z - 1))
  assert.ok(tiles.every((t) => t.z >= 14 && t.z <= 19))
  for (let i = 0; i < view.w; i += 24)
    for (let j = 0; j < view.h; j += 35) {
      assert.equal(
        tiles.filter((t) => i >= t.left && i < t.left + 256 && j >= t.top && j < t.top + 256).length,
        1,
      )
    }
})
test('Overlapping tile assembly preserves all RGBN pixels, edges and interior seams', async () => {
  const input = Float32Array.from({ length: 4 * N }, (_, i) => i)
  let count = 0
  const out = await tiled(input, 4, async (tile, step) => {
    assert.equal(++count, step)
    const result = new Float32Array(4 * 512 ** 2)
    for (let j = 0; j < 512 * 4; j++)
      for (let i = 0; i < 512; i++) result[j * 512 + i] = tile[(j >> 2) * 128 + (i >> 2)]
    return result
  })
  assert.equal(count, 6)
  for (let j = 0; j < H * 4 * S; j++)
    for (let i = 0; i < W * S; i++) assert.equal(out[j * W * S + i], input[(j >> 2) * W + (i >> 2)])
})
test('OpenSR uses RGBN reflectance and back projection preserves the measured block mean', () => {
  const raw = new Uint16Array(4 * N).fill(1420)
  raw.fill(4050, 3 * N)
  assert.deepEqual(inputFor(raw, 'opensr'), inputFor(raw, 'sen2sr'))
  assert.throws(() => inputFor(raw.slice(0, 3 * N), 'opensr'))
  const plane = Float32Array.from({ length: N }, (_, i) => (i % 31) / 44)
  const pred = Float32Array.from({ length: 16 * N }, (_, i) => (i % 7) / 10)
  const out = backProject(plane, pred)
  for (let i = 0; i < N; i++) {
    let sum = 0
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 4; k++) sum += out[(Math.floor(i / W) * 4 + j) * W * 4 + 4 * (i % W) + k]
    assert.ok(Math.abs(sum / 16 - plane[i]) < 1e-6)
  }
})
import { gzipSync } from 'node:zlib'
import { load } from '../src/imagery.js'
test('The compressed download retries one failed part and reassembles in order', async () => {
  const data = new TextEncoder().encode('Weights for an inference test'.repeat(4000))
  const zipped = gzipSync(data)
  const split = Math.ceil(zipped.length / 5)
  const calls = [0, 0, 0, 0, 0],
    log = []
  const result = await downloadGraph(
    'https://example.org/model?v=1',
    (p) => log.push(p),
    new AbortController().signal,
    async (url) => {
      const part = Number(url.pathname.split('.part')[1])
      calls[part]++
      if (part === 2 && calls[part] === 1) throw Error('lost connection')
      const bytes = zipped.subarray(part * split, (part + 1) * split)
      return new Response(part === 0 ? new Uint8Array([5, ...bytes]) : bytes)
    },
  )
  assert.deepEqual(new Uint8Array(result), data)
  assert.deepEqual(calls, [1, 1, 2, 1, 1])
  assert.equal(log.at(-1), 100)
})
test('An incomplete snapshot is retried before display', async (t) => {
  let attempts = 0
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(new Uint16Array(++attempts === 1 ? 1 : 4 * N)),
  )
  const entry = await load({ id: 'test' }, { item: 'fake' }, new AbortController().signal)
  assert.equal(attempts, 2)
  assert.equal(entry.cube.length, 4 * N)
})
