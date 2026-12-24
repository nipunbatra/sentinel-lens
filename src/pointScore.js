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
  quick: 'QuickSRNet Small',
  srnet: 'SRNet',
  l1c: 'Sentinel-2 L1C',
  l1ccubic: 'Bicubic L1C',
  satlas1: 'Satlas · 1 date',
  satlas4: 'Satlas · 4 dates',
  satlas8: 'Satlas · 8 dates',
  highres8: 'HighResNet · 8 dates',
  satlas8rep: 'Satlas · 1 date × 8',
  highres8rep: 'HighResNet · 1 date × 8',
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

export const methodKeys = {
  tank: Object.keys(methods),
  kiln: ['native', 'bicubic', 'plus', 'rgb', 'quick', 'srnet'],
}
export const temporal = new Set([
  'l1c',
  'l1ccubic',
  'satlas1',
  'satlas4',
  'satlas8',
  'highres8',
  'satlas8rep',
  'highres8rep',
])
const ratio = (a, b) => (b ? a / b : null)
export function metrics({ hit, miss, extra }) {
  return {
    precision: ratio(hit, hit + extra),
    recall: ratio(hit, hit + miss),
    f1: ratio(2 * hit, 2 * hit + miss + extra),
  }
}
export const pct = (v) => (v == null ? '—' : (v * 100).toFixed(1) + '%')
export function groupName(site, mark) {
  return site.target === 'kiln' ? mark[2] : mark[3] < 15 ? '<15 m' : '≥15 m'
}

// Missing, invalid and valid empty replies must remain distinguishable.
// Match every object once before breaking down recall by subtype.
export function summaryRows(sites, reader, radius, scope = 'paired') {
  const keys = methodKeys[sites[0].target]
  const trial = (s, k) => reader.runs[s.id + '-' + k]
  const seen = keys.filter((k) => sites.some((s) => trial(s, k)))
  const valid = (s, k) => Array.isArray(trial(s, k)?.points)
  const common = sites.filter((s) => seen.length > 0 && seen.every((k) => valid(s, k)))
  return keys.map((key) => {
    const used = (scope === 'paired' ? common : sites).filter((s) => valid(s, key))
    const row = {
      key,
      used: used.map((s) => s.id),
      total: sites.length,
      labels: 0,
      controls: 0,
      valid: sites.filter((s) => valid(s, key)).length,
      invalid: sites.filter((s) => trial(s, key) && !valid(s, key)).length,
      hit: 0,
      miss: 0,
      extra: 0,
      controlExtra: 0,
      groups: {},
    }
    for (const site of used) {
      const points = trial(site, key).points
      const t = matchCenters(site, points, radius)
      row.labels += site.marks.length
      row.hit += t.hit
      row.miss += t.miss
      row.extra += t.extra
      if (!site.marks.length) {
        row.controls++
        row.controlExtra += t.extra
      }
      site.marks.forEach((mark, j) => {
        const bucket = (row.groups[groupName(site, mark)] ??= { hits: 0, n: 0 })
        bucket.hits += Number(t.owners[j] >= 0)
        bucket.n++
      })
    }
    return { ...row, ...metrics(row) }
  })
}
