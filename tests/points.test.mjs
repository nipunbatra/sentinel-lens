import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { matchCenters, parsePoints, methods } from '../src/pointScore.js'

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
      if (model !== 'flash') assert.equal(Object.keys(runs).length, split === 'kochi' ? 21 : 36)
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
