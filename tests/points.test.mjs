import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import {
  matchCenters,
  parsePoints,
  methods,
  metrics,
  methodKeys,
  summaryRows,
} from '../src/pointScore.js'

const pilot = (f) => JSON.parse(readFileSync('public/pilot/' + f + '.json'))
test('One prediction cannot match two objects and flexible matches can be reassigned', () => {
  const s = {
    width: 1000,
    marks: [
      [10, 0],
      [22, 0],
    ],
  }
  assert.equal(matchCenters(s, [[15, 0]], 8).hit, 1)
  const result = matchCenters(
    s,
    [
      [15, 0],
      [9, 0],
    ],
    8,
  )
  assert.equal(result.hit, 2)
  assert.deepEqual(result.prediction, [1, 0])
  assert.equal(
    matchCenters(
      s,
      [
        [10, 0],
        [10, 0],
      ],
      8,
    ).extra,
    1,
  )
  assert.equal(matchCenters({ ...s, marks: [] }, [[1, 0]], 8).extra, 1)
  assert.equal(matchCenters(s, [], 8).miss, 2)
  assert.equal(matchCenters(s, null, 8), null)
})
test('Prompt replies accept JSON points and reject bad coordinates', () => {
  assert.deepEqual(parsePoints('```json\n[{"point_2d":[42,70]}]\n```'), [[42, 70]])
  assert.deepEqual(parsePoints('[]'), [])
  for (const v of ['{}', '[[-1,42]]', '[[1,1001]]', '[true]', 'There are none.'])
    assert.throws(() => parsePoints(v))
})
test('Every stored model response is tied to its original image and can be scored', () => {
  for (const split of ['kochi', 'kilns']) {
    const records = pilot(split)
    assert.equal(records.length, split === 'kochi' ? 3 : 12)
    for (const model of split === 'kochi' ? ['qwen', 'cues', 'flash'] : ['qwen', 'cues']) {
      const { runs } = pilot(split + '-' + model)
      if (model !== 'flash')
        assert.equal(
          Object.keys(runs).length,
          records.length * methodKeys[records[0].target].length,
        )
      for (const [id, r] of Object.entries(runs)) {
        const [patch, k] = id.split('-')
        assert.ok(methods[k])
        assert.ok(records.some((s) => s.id === patch))
        const png = readFileSync('public/pilot/' + id + '.png')
        assert.equal(png.readUInt32BE(16), 640)
        assert.equal(png.readUInt32BE(20), 640)
        assert.equal(createHash('sha256').update(png).digest('hex'), r.sha256)
        if (r.points) assert.deepEqual(parsePoints(r.answer), r.points)
        else assert.throws(() => parsePoints(r.answer))
      }
    }
  }
})
test('Dense roofs and Bangladesh kiln matches reproduce the reported pilot', () => {
  for (const [split, id, keys, radius, results] of [
    ['kochi', 'dense', ['native', 'reference', 'opensr'], 8, [1, 23, 4]],
    ['kilns', 'yard3', ['native', 'bicubic', 'plus'], 30, [5, 0, 8]],
  ]) {
    const scene = pilot(split).find((s) => s.id === id)
    const { runs } = pilot(split + '-qwen')
    assert.deepEqual(
      keys.map((k) => matchCenters(scene, runs[id + '-' + k].points, radius).hit),
      results,
    )
  }
})

test('Paired kiln results keep label identities, missing answers and controls distinct', () => {
  const { runs } = pilot('kilns-qwen')
  const outcomes = [0, 0, 0, 0]
  const totals = {}
  let count = 0
  for (const scene of pilot('kilns')) {
    const scores = ['native', 'bicubic', 'plus'].map((k) =>
      matchCenters(scene, runs[scene.id + '-' + k].points, 30),
    )
    if (!scene.marks.length || scores.some((s) => !s)) continue
    count++
    scene.marks.forEach((mark, j) => {
      const found = scores.map((s) => Number(s.owners[j] >= 0))
      const type = mark[2]
      const row = (totals[type] ??= [0, 0, 0, 0])
      row[0]++
      found.forEach((n, i) => {
        row[i + 1] += n
      })
      if (type === 'Zigzag') outcomes[2 * found[1] + found[2]]++
    })
  }
  assert.equal(count, 8)
  assert.deepEqual(totals, { Zigzag: [32, 12, 14, 16], FCBK: [16, 0, 7, 4], CFCBK: [10, 2, 7, 6] })
  assert.deepEqual(outcomes, [7, 11, 9, 5])
})

test('A correct count can miss locations in the independent image', () => {
  const scene = pilot('kochi')[0]
  const points = pilot('kochi-flash').runs['dense-reference'].points
  assert.equal(points.length, scene.marks.length)
  assert.deepEqual(
    [5, 8, 10].map((r) => matchCenters(scene, points, r).hit),
    [4, 9, 13],
  )
})

test('Metrics use pooled counts and distinguish an undefined rate from a zero', () => {
  assert.deepEqual(metrics({ hit: 0, miss: 0, extra: 0 }), {
    precision: null,
    recall: null,
    f1: null,
  })
  assert.deepEqual(metrics({ hit: 0, miss: 3, extra: 0 }), { precision: null, recall: 0, f1: 0 })
  assert.deepEqual(metrics({ hit: 0, miss: 0, extra: 3 }), { precision: 0, recall: null, f1: 0 })
  assert.deepEqual(metrics({ hit: 2, miss: 1, extra: 2 }), {
    precision: 0.5,
    recall: 2 / 3,
    f1: 4 / 7,
  })
  const sites = pilot('kochi'),
    plain = pilot('kochi-qwen')
  const rows = summaryRows(sites, plain, 8)
  assert.equal(rows.length, 17)
  for (const r of rows) {
    assert.equal(r.labels, 30)
    assert.equal(r.controls, 1)
    assert.equal(r.controlExtra, 1)
    assert.deepEqual(r.used, ['dense', 'mixed', 'empty'])
  }
  const ref = rows.find((r) => r.key === 'reference')
  assert.equal(ref.precision, 28 / 30)
  assert.equal(ref.recall, 28 / 30)
  assert.equal(rows.find((r) => r.key === 'satlas1').f1, 10 / 38)
  assert.equal(rows.find((r) => r.key === 'satlas8').hit, 4)
  assert.equal(rows.find((r) => r.key === 'satlas8rep').hit, 0)
})
test('Shared kiln analysis excludes the union of invalid sites, including controls', () => {
  const sites = pilot('kilns'),
    reader = pilot('kilns-qwen')
  const rows = summaryRows(sites, reader, 30)
  assert.deepEqual(
    rows.map((r) => [r.key, r.hit, r.extra, r.miss]),
    [
      ['native', 14, 45, 34],
      ['bicubic', 23, 13, 25],
      ['plus', 17, 6, 31],
      ['rgb', 32, 14, 16],
      ['quick', 24, 39, 24],
      ['srnet', 34, 14, 14],
    ],
  )
  for (const r of rows) {
    assert.equal(r.used.length, 9)
    assert.equal(r.labels, 48)
    assert.equal(r.controls, 2)
    assert.equal(r.controlExtra, 2)
    assert.equal(
      r.hit,
      Object.values(r.groups).reduce((a, g) => a + g.hits, 0),
    )
  }
  const all = summaryRows(sites, reader, 30, 'available')
  assert.equal(all[0].used.length, 12)
  assert.equal(all[0].labels, 71)
  assert.equal(all[1].invalid, 1)
  assert.equal(all[5].labels, 58)
})
test('Gemini partial coverage does not count missing runs as zero detections', () => {
  const rows = summaryRows(pilot('kochi'), pilot('kochi-flash'), 8)
  assert.deepEqual(rows.find((r) => r.key === 'reference').used, ['dense', 'mixed'])
  assert.deepEqual(rows.find((r) => r.key === 'native').used, ['dense', 'mixed'])
  assert.equal(rows.find((r) => r.key === 'srnet').precision, null)
  assert.equal(rows.find((r) => r.key === 'srnet').used.length, 0)
})
