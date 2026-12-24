// Node-only analysis. Use the app's own one-to-one matching rule.
import { readFileSync } from 'node:fs'
import { matchCenters, limits, methods } from '../src/pointScore.js'
const load = (id) =>
  JSON.parse(readFileSync(new URL('../public/pilot/' + id + '.json', import.meta.url)))
const csv = (row) =>
  console.log(row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
const siteUrl = 'https://nipunbatra.github.io/sentinel-lens/?lab=detect'
const all = process.argv.includes('--all')
csv([
  'site',
  'source',
  'reader',
  'prompt_variant',
  'radius_m',
  'label_id',
  'type',
  'approx_width_m',
  'x_1000',
  'y_1000',
  'complete_site',
  'native',
  'reference',
  'bicubic',
  'opensr',
  'sen2sr',
  'plus',
  'rgb',
  'bicubic_vs_learned',
  'open_label',
])
for (const split of ['kochi', 'kilns']) {
  const tank = split === 'kochi'
  const scenes = load(split)
  const inputs = tank ? Object.keys(methods) : ['native', 'bicubic', 'plus']
  const variants = all ? (tank ? ['qwen', 'cues', 'flash'] : ['qwen', 'cues']) : ['qwen']
  for (const variant of variants) {
    const { runs, model } = load(split + '-' + variant)
    for (const s of scenes)
      for (const i of all ? [0, 1, 2] : [1]) {
        const r = limits[s.target][i]
        const scores = Object.fromEntries(
          inputs.map((k) => [k, matchCenters(s, runs[s.id + '-' + k]?.points, r)]),
        )
        const complete = inputs.every((k) => scores[k])
        const method = tank ? 'opensr' : 'plus'
        s.marks.forEach(([x, y, type, d], j) => {
          const hit = (k) => (scores[k] ? Number(scores[k].owners[j] >= 0) : '')
          const outcome =
            !scores.bicubic || !scores[method]
              ? 'unscored'
              : ['neither', method + ' only', 'bicubic only', 'both'][
                  2 * hit('bicubic') + hit(method)
                ]
          const url =
            siteUrl +
            '&site=' +
            s.id +
            '&reader=' +
            variant +
            '&method=' +
            method +
            '&tolerance=' +
            i +
            '&label=' +
            (j + 1)
          csv([
            s.id,
            s.source,
            model,
            variant,
            r,
            j + 1,
            type,
            d,
            x,
            y,
            Number(complete),
            ...Object.keys(methods).map(hit),
            outcome,
            url,
          ])
        })
      }
  }
}
