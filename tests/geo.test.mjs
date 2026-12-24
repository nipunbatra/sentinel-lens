import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makePatch, coordinates, parsePoint } from '../src/geo.js'
import { catalog, bounds } from '../src/imagery.js'
import { N, inputFor } from '../src/pixels.js'

test('A map patch matches independent PROJ calculations on four continents', () => {
  for (const [lat, lon, epsg, west, north] of [
    [9.9681, 76.2582, 32643, 636480, 1103100],
    [-33.8688, 151.2093, 32756, 332920, 6251900],
    [40.7128, -74.006, 32618, 582520, 4508320],
    [-33.9249, 18.4241, 32734, 260440, 6244140],
  ]) {
    const site = makePatch(lat, lon)
    assert.deepEqual([site.epsg, site.west, site.north], [epsg, west, north])
    assert.deepEqual(site.dates, [])
    assert.equal(site.id, makePatch(lat, lon).id)
    assert.notEqual(site.id, makePatch(lat + 0.01, lon).id)
    for (const g of [10, 20]) {
      assert.deepEqual(
        bounds(
          site,
          { 'proj:transform': [g, 0, west, 0, -g, north], 'proj:shape': [1920 / g, 2880 / g] },
          g,
        ),
        [0, 0, 2880 / g, 1920 / g],
      )
    }
  }
})
test('Map grid handles dateline, Norway and Svalbard', () => {
  for (const [lat, lon, epsg] of [
    [60, 5, 32632],
    [77, 10, 32633],
    [76, 22, 32635],
    [78, 34, 32637],
    [0, -180, 32601],
    [0, 180, 32660],
  ]) {
    const patch = makePatch(lat, lon)
    assert.equal(patch.epsg, epsg)
    for (const [a, b] of patch.corners) assert.ok(Math.abs(a - lat) < 0.1 && Math.abs(b - lon) < 0.1)
  }
})
test('Search validates latitude and longitude and labels hemispheres', () => {
  assert.deepEqual(parsePoint(' -33.90, 18.42 '), { lat: -33.9, lon: 18.42 })
  assert.equal(coordinates(parsePoint('-1.2 -2.4')), '1.2000° S, 2.4000° W')
  for (const invalid of [
    ',',
    ',0',
    '45,',
    '91,0',
    '84,50',
    '-80.1,5',
    '8,181',
    '1.2,3,4',
    'NaN 4',
    'Bengaluru',
  ])
    assert.equal(parsePoint(invalid), null)
})
test('New general RGB models consume the identical display RGB and ignore NIR', () => {
  const input = new Uint16Array(4 * N).fill(1300)
  input.fill(8000, 3 * N)
  for (const id of ['quick', 'srnet'])
    assert.deepEqual(inputFor(input, id), inputFor(input.slice(0, 3 * N), 'rgb'))
})
test('Live catalog retains cloudy days for manual selection, rejecting wrong or partial grids', async (t) => {
  const site = makePatch(-33.8688, 151.2093)
  const band = (g, dx = 0) => ({
    'proj:transform': [g, 0, site.west + dx, 0, -g, site.north],
    'proj:shape': [1920 / g, 2880 / g],
  })
  const feature = (id, day, cloud, epsg = site.epsg, red = band(10)) => ({
    id,
    properties: {
      datetime: '2026-08-0' + day + 'T00:00:00Z',
      'eo:cloud_cover': cloud,
      'proj:epsg': epsg,
    },
    assets: { red, green: band(10), blue: band(10), scl: band(20) },
  })
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      features: [
        feature('partial', 1, 1, site.epsg, band(10, 30)),
        feature('wrong', 2, 0, 32656),
        feature('cloudy', 4, 82),
        feature('second', 3, 20),
        feature('first', 3, 5),
      ],
    }),
  )
  assert.deepEqual(
    (await catalog(site)).map((d) => d.item),
    ['first', 'cloudy'],
  )
  assert.deepEqual(
    (await catalog({ ...site, custom: false })).map((d) => d.item),
    ['first'],
  )
})
