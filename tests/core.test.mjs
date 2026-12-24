import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { bounds, hasReference } from '../src/imagery.js'
import { N, W, H, S, original, inputFor, render, constrain } from '../src/pixels.js'
const sites = JSON.parse(readFileSync('public/scenes/index.json'))
test('All sites have aligned, finite snapshots and display assets', () => {
  assert.equal(sites.length, 8)
  for (const s of sites) {
    assert.ok(s.dates.length)
    assert.equal(s.west % 20, 0)
    assert.equal(s.north % 20, 0)
    assert.ok(statSync('public/scenes/' + s.id + '/thumb.webp').size > 500)
    for (const d of s.dates) {
      assert.equal(d.item.split('_')[2].slice(0, 8), d.date.replaceAll('-', ''))
      const data = readFileSync('public/scenes/' + s.id + '/' + d.item + '.bin')
      assert.equal(data.length, N * 8)
      const arr = new Uint16Array(data.buffer, data.byteOffset, N * 4)
      assert.ok(arr.every((x) => x <= 10000) && arr.some((x) => x > 500))
    }
    if (hasReference(s)) {
      assert.equal(s.dates[0].date, '2018-02-03')
      assert.ok(statSync('public/reference/' + s.id + '.webp').size > 100000)
    }
  }
})
test('COG window is aligned with UTM bounds and rejects a partial tile', () => {
  const a = { 'proj:shape': [10980, 10980], 'proj:transform': [10, 0, 600000, 0, -10, 1200000] }
  const s = sites[0]
  assert.deepEqual(bounds(s, a), [3648, 9690, 3648 + W, 9690 + H])
  assert.equal(bounds({ ...s, west: 599980 }, a), null)
  assert.equal(bounds({ ...s, west: s.west + 5 }, a), null)
  assert.deepEqual(bounds(s, { ...a, 'proj:transform': [20, 0, 600000, 0, -20, 1200000] }, 20), [
    1824,
    4845,
    1824 + W / 2,
    4845 + H / 2,
  ])
})
test('RGB stays independent from NIR and uses exactly the displayed values', () => {
  const cube = new Uint16Array(N * 4).fill(1200)
  cube.fill(9000, N * 3)
  const rgb = inputFor(cube, 'rgb')
  assert.equal(rgb.length, 3 * N)
  assert.deepEqual(rgb, inputFor(cube.slice(0, 3 * N), 'rgb'))
  assert.equal(Math.round(rgb[0] * 255), original(cube)[0])
  assert.throws(() => inputFor(cube.slice(0, 3 * N), 'sen2sr'))
  assert.equal(inputFor(cube, 'sen2sr')[3 * N], Math.fround(0.9))
  const pixels = render(rgb, 'bicubic')
  assert.equal(pixels.length, 4 * N * S * S)
  assert.equal(pixels[0], pixels[pixels.length - 2])
})
test('SEN2SR low-pass correction preserves a constant reflectance field', () => {
  const fixed = constrain(new Float32Array(N).fill(0.1), new Float32Array(N * S * S).fill(0.8))
  assert.ok(fixed.every((v) => Math.abs(v - 0.1) < 0.00001))
})
