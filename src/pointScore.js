// Maximum cardinality one-to-one assignment inside a fixed metric radius.
// A prediction can explain only one roof, even if several circles touch.
export function matchCenters(scene, points, radius) {
  if (!Array.isArray(points)) return null
  const labels = scene.marks,
    distances = points.map(([x, y]) =>
      labels.map(([u, v]) => (Math.hypot(x - u, y - v) * scene.width) / 1000),
    )
  const neighbors = distances.map((row) =>
    row
      .map((d, i) => i)
      .filter((i) => row[i] <= radius)
      .sort((i, j) => row[i] - row[j]),
  )
  const owners = Array(labels.length).fill(-1)
  function add(p, seen) {
    for (const mark of neighbors[p]) {
      if (seen.has(mark)) continue
      seen.add(mark)
      if (owners[mark] < 0 || add(owners[mark], seen)) {
        owners[mark] = p
        return true
      }
    }
    return false
  }
  const n = points.reduce((count, _, i) => count + Number(add(i, new Set())), 0)
  const prediction = points.map((_, i) => owners.indexOf(i))
  return { hit: n, extra: points.length - n, miss: labels.length - n, owners, prediction }
}
export const methods = {
  native: 'Sentinel-2',
  reference: 'DigitalGlobe',
  bicubic: 'Bicubic',
  opensr: 'OpenSR GAN',
  sen2sr: 'SEN2SR Lite',
  plus: 'Real-ESRGAN x4+',
  rgb: 'Real-ESRGAN',
}
export const limits = { tank: [5, 8, 10], kiln: [20, 30, 40] }
export function parsePoints(value) {
  const list = JSON.parse(value.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''))
  if (!Array.isArray(list) || list.length > 300) throw Error('Expected up to 300 points.')
  return list.map((item) => {
    const p = item?.point_2d ?? item
    if (
      !Array.isArray(p) ||
      p.length !== 2 ||
      !p.every((n) => Number.isFinite(n) && n >= 0 && n <= 1000)
    )
      throw Error('Use [x,y] points between 0 and 1000.')
    return p
  })
}
