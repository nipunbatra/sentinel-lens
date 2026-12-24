// Build the published tables with the same scorer as the interactive lab.
import { readFileSync, writeFileSync } from 'node:fs'
import {
  matchCenters,
  methods,
  methodKeys,
  limits,
  metrics,
  summaryRows,
  temporal,
} from '../src/pointScore.js'
const root = new URL('../public/', import.meta.url)
const load = (name) => JSON.parse(readFileSync(new URL('pilot/' + name + '.json', root)))
const encode = (data) =>
  data
    .map((row) => row.map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(','))
    .join('\n') + '\n'
const write = (filename, rows) => writeFileSync(new URL('lab/' + filename, root), encode(rows))
const scores = [
  [
    'site',
    'source',
    'reader',
    'variant',
    'method',
    'radius_m',
    'labels',
    'predictions',
    'matches',
    'misses',
    'extras',
    'points_xy_1000',
    'matched_label_ids_1_based',
    'precision',
    'recall',
    'f1',
    'input',
    'condition',
  ],
]
const totals = [
  [
    'task',
    'reader',
    'prompt',
    'radius_m',
    'scope',
    'input',
    'method',
    'sites_used',
    'sites_total',
    'valid_replies',
    'invalid_replies',
    'unavailable',
    'controls_used',
    'labels',
    'TP',
    'FP',
    'FN',
    'precision',
    'recall',
    'f1',
    'FP_on_controls',
    'sites',
    'condition',
  ],
]
const strata = [
  [
    'task',
    'reader',
    'prompt',
    'radius_m',
    'scope',
    'input',
    'stratum',
    'matched',
    'labels',
    'recall',
    'sites',
  ],
]
const status = [['task', 'site', 'reader', 'prompt', 'method', 'status', 'sha256']]
const condition = (k, t) =>
  k === 'reference'
    ? 'DigitalGlobe 2018-02-01'
    : temporal.has(k)
      ? 'L1C ' +
        (k.endsWith('rep')
          ? '2018-02-03 repeated 8 times'
          : k === 'satlas4'
            ? '4 dates'
            : k.endsWith('8')
              ? '8 dates'
              : '2018-02-03')
      : t === 'tank'
        ? 'L2A 2018-02-03'
        : 'SentinelKilnDB RGB'
for (const split of ['kochi', 'kilns']) {
  const sites = load(split)
  const t = sites[0].target
  for (const variant of t === 'tank' ? ['qwen', 'cues', 'flash'] : ['qwen', 'cues']) {
    const reader = load(split + '-' + variant)
    for (const s of sites)
      for (const key of methodKeys[t]) {
        const run = reader.runs[s.id + '-' + key]
        status.push([
          t,
          s.id,
          reader.model,
          variant,
          key,
          !run ? 'not run' : !run.points ? 'invalid' : 'scored',
          run?.sha256,
        ])
        if (!run?.points) continue
        for (const radius of limits[t]) {
          const { points } = run
          const r = matchCenters(s, points, radius)
          const { precision, recall, f1 } = metrics(r)
          scores.push([
            s.id,
            temporal.has(key)
              ? 'kochistudy/sources.json'
              : key === 'reference'
                ? 'DigitalGlobe 2018-02-01'
                : s.source,
            reader.model,
            variant,
            key,
            radius,
            s.marks.length,
            points.length,
            r.hit,
            r.miss,
            r.extra,
            points.map((p) => p.join(' ')).join('|'),
            r.prediction.map((j) => (j < 0 ? '-' : j + 1)).join('|'),
            precision,
            recall,
            f1,
            methods[key],
            condition(key, t),
          ])
        }
      }
    for (const radius of limits[t])
      for (const scope of ['paired', 'available']) {
        for (const r of summaryRows(sites, reader, radius, scope)) {
          const prefix = [t, reader.model, variant, radius, scope, methods[r.key]]
          const n = r.used.length
          totals.push([
            ...prefix,
            r.key,
            n,
            r.total,
            r.valid,
            r.invalid,
            r.total - r.valid - r.invalid,
            n ? r.controls : null,
            n ? r.labels : null,
            n ? r.hit : null,
            n ? r.extra : null,
            n ? r.miss : null,
            r.precision,
            r.recall,
            r.f1,
            n ? r.controlExtra : null,
            r.used.join('|'),
            condition(r.key, t),
          ])
          for (const [group, { hits, n }] of Object.entries(r.groups))
            strata.push([...prefix, group, hits, n, hits / n, r.used.join('|')])
        }
      }
  }
}
write('scores.csv', scores)
write('precision-recall.csv', totals)
write('recall-by-type.csv', strata)
write('coverage.csv', status)
