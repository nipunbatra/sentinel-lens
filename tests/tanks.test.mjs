import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { SIDE, OUT, frames, indices, studyInput, rgba, pairs, scores, summary } from '../src/tanks.js'

const load = (path) => JSON.parse(readFileSync(path, 'utf8'))
const stack = readFileSync('public/kochistudy/l1c.rgb')
const records = load('public/kochistudy/sources.json')
const geometry = load('public/kochistudy/geometry.json')
const lines = pairs(geometry.referenceCenters)
test('Eight distinct dates, published L1C imagery, and valid fixed-size inference inputs', () => {
  const n = SIDE ** 2 * 3
  assert.equal(stack.length, 8 * n)
  assert.equal(new Set(records.map((r) => r.date)).size, 8)
  assert.equal(records[0].date, '2018-02-03')
  for (const r of records) {
    assert.match(r.url, /MSIL1C_.*_TCI.jp2$/)
    assert.match(r.sha256, /^[a-f0-9]{64}$/)
  }
  const unique = new Set()
  for (let i = 0; i < 8; i++) unique.add(stack.subarray(i * n, (i + 1) * n).toString('hex'))
  assert.equal(unique.size, 8)
  for (const [id, size] of Object.entries(frames)) {
    assert.ok(statSync('public/models/' + id + '.onnx').size > 1e6)
    assert.equal(studyInput(stack, id, 'stack').length, n * size)
  }
  assert.deepEqual(indices('satlas4', 'reverse'), [3, 2, 1, 0])
  assert.deepEqual(indices('highres8', 'repeat'), Array(8).fill(0))
  const repeated = studyInput(stack, 'satlas8', 'repeat')
  assert.deepEqual(repeated.slice(0, n), repeated.slice(-n))
  assert.deepEqual(studyInput(stack, 'satlas8', 'reverse').slice(-n), repeated.slice(0, n))
  assert.throws(() => studyInput(stack.slice(1), 'satlas1', 'stack'))
  assert.throws(() => indices('satlas8', 'shuffle'))
})
test('Each roof pair stays in its reference row, the native baseline passes no 10% gap tests', () => {
  assert.equal(geometry.referenceCenters.flat().length, 21)
  assert.equal(lines.length, 16)
  assert.deepEqual([lines[0].id, lines[3].id, lines.at(-1).id], ['A1', 'B1', 'E4'])
  const pixels = rgba(studyInput(stack, 'satlas1', 'stack'), SIDE)
  assert.deepEqual(summary(scores(pixels, SIDE, lines), 0.1), { hits: 0, min: 0, max: 0 })
})
test('A central dip separates bright endpoints and a continuous roof does not', () => {
  const pixels = new Uint8ClampedArray(4 * OUT ** 2).fill(250)
  const p = [{ a: [40, 60], b: [60, 60] }]
  assert.equal(summary(scores(pixels, OUT, p), 0.1).hits, 0)
  for (let y = 50; y < 70; y++) pixels.fill(220, (y * OUT + 47) * 4, (y * OUT + 53) * 4)
  const s = scores(pixels, OUT, p)
  assert.deepEqual(summary(s, 0.1), { hits: 1, min: 1, max: 1 })
  assert.equal(summary(s, 0.15).hits, 0)
})
test('The 14 gallery links have archived RGBN data, valid cameras, and known site provenance', () => {
  const sites = load('src/cases.json')
  assert.equal(new Set(sites.map((s) => s.id)).size, 14)
  assert.equal(sites.filter((s) => s.id.startsWith('kiln')).length, 4)
  for (const {
    id,
    dates,
    study,
    focus: { x, y, z },
  } of sites) {
    assert.ok(x > 0 && y > 0 && x < 1 && y < 1 && z >= 1)
    assert.match(study, /^https:\/\//)
    assert.equal(dates.length, 1)
    assert.ok(dates[0].item.includes(dates[0].date.replaceAll('-', '')))
    assert.equal(statSync('public/scenes/' + id + '/' + dates[0].item + '.bin').size, 288 * 192 * 4 * 2)
  }
})
