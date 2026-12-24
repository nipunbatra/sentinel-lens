import React, { useState } from 'react'
import { DownloadSimple } from '@phosphor-icons/react'
import { methods, pct, summaryRows } from './pointScore.js'
import './performance.css'

const scopes = { paired: 'Same patches', available: 'All valid runs', patch: 'This patch' }
const fields = { precision: 'Precision', recall: 'Recall', f1: 'F1' }
const source =
  'https://www.esri.com/arcgis-blog/products/arcgis-living-atlas/imagery/learn-to-use-ai-to-extract-information-from-world-imagery'

function Rate({ value }) {
  return (
    <td className="rate">
      {value != null && <i aria-hidden="true" style={{ width: value * 100 + '%' }} />}
      <span>{pct(value)}</span>
    </td>
  )
}

export default function Performance({
  sites,
  reader,
  site,
  vision,
  radius,
  sr,
  onPick,
  scope,
  setScope,
}) {
  const [sort, order] = useState('')
  const [types, byType] = useState(false)
  const tank = site.target === 'tank'
  const rows = summaryRows(scope === 'patch' ? [site] : sites, reader, radius, scope)
  const first = rows.find((r) => r.valid)
  const groups = tank ? ['<15 m', '≥15 m'] : ['Zigzag', 'FCBK', 'CFCBK']
  const shown = sort && !types ? [...rows].sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1)) : rows
  const used = first?.used ?? []
  const unseen = sites.filter((s) => !used.includes(s.id))
  const name = vision === 'cues' ? 'Qwen3.5-4B + cues' : reader.model.split('/').pop()
  return (
    <section className="pr" id="scores">
      <div className="pr-top">
        <div>
          <h2>Precision and recall</h2>
          <p>
            {name} · {radius} m radius ·{' '}
            {scope === 'patch'
              ? site.title
              : scope === 'paired'
                ? used.length +
                  ' of ' +
                  sites.length +
                  ' patches · ' +
                  (first?.labels ?? 0) +
                  ' labels · ' +
                  (first?.controls ?? 0) +
                  (first?.controls === 1 ? ' control' : ' controls')
                : 'Different coverage by method'}
          </p>
        </div>
        <div className="obj-tabs">
          {Object.entries(scopes).map(([k, v]) => (
            <button key={k} aria-pressed={scope === k} onClick={() => setScope(k)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="pr-toggles">
        <label>
          <input type="checkbox" checked={types} onChange={(e) => byType(e.target.checked)} />
          Recall by {tank ? 'roof diameter' : 'kiln type'}
        </label>
        <a href="./lab/precision-recall.csv" download>
          <DownloadSimple size={16} />
          All methods CSV
        </a>
      </div>
      {scope === 'paired' && unseen.length > 0 && (
        <p className="pr-note">
          Excluded because at least one tested method lacks a valid reply
          {unseen.map((s) => ' · ' + s.title).join('')}
        </p>
      )}
      {scope === 'available' && (
        <p className="pr-note">
          Each method uses its own valid replies. Check the patch and label counts before comparing.
        </p>
      )}
      <div className="pr-scroll" tabIndex="0" aria-label="Scores by input">
        <table>
          <thead>
            <tr>
              <th>
                <button onClick={() => order('')} title="Restore original order">
                  Input{sort && !types ? ' ↺' : ''}
                </button>
              </th>
              {types
                ? groups.map((g) => <th key={g}>{g}</th>)
                : Object.entries(fields).map(([key, title]) => (
                    <th key={key} aria-sort={sort === key ? 'descending' : 'none'}>
                      <button
                        title={'Sort by ' + title}
                        onClick={() => order(sort === key ? '' : key)}
                      >
                        {title} {sort === key ? '↓' : '↕'}
                      </button>
                    </th>
                  ))}
              <th title="True positives">TP</th>
              <th title="False positives">FP</th>
              <th title="False negatives">FN</th>
              <th>Labels</th>
              <th>Patches</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const canSelect =
                !['native', 'reference'].includes(r.key) && (tank || r.key !== 'bicubic')
              const scored = r.used.length > 0
              return (
                <tr key={r.key} className={r.key === sr ? 'current' : ''}>
                  <th scope="row">
                    {canSelect ? (
                      <button onClick={() => onPick(r.key)}>{methods[r.key]} ↗</button>
                    ) : (
                      methods[r.key]
                    )}
                  </th>
                  {types
                    ? groups.map((g) => {
                        const b = r.groups[g]
                        return (
                          <td key={g}>
                            {b ? b.hits + '/' + b.n + ' · ' + pct(b.hits / b.n) : '—'}
                          </td>
                        )
                      })
                    : Object.keys(fields).map((k) => <Rate key={k} value={r[k]} />)}
                  <td>{scored ? r.hit : '—'}</td>
                  <td>{scored ? r.extra : '—'}</td>
                  <td>{scored ? r.miss : '—'}</td>
                  <td>{scored ? r.labels : '—'}</td>
                  <td title={r.used.join(', ')}>
                    {r.used.length}/{r.total}
                  </td>
                </tr>
              )
            })}
            <tr className="pr-map">
              <th scope="row">Esri World Imagery</th>
              <td colSpan={(types ? groups.length : 3) + 5}>
                Visual context only · <a href={source}>Esri usage terms ↗</a>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="pr-key">
        {types
          ? 'Groups use existing labels. Extra predictions have no subtype, so precision is reported for the full target class.'
          : 'Precision is the share of predictions that match a label. Recall is the share of labels found. F1 is their harmonic mean.'}{' '}
        Counts are pooled before division. A dash means undefined or unscored.
      </p>
      <details>
        <summary>What counts as a match?</summary>
        <p>
          Each predicted centre can match one label within {radius} m. TP counts matches, FP counts
          extra points, and FN counts misses. Empty controls contribute false positives. Invalid
          responses stay separate from empty lists. The saved replies contain no confidence scores,
          so each condition gives one precision–recall point.
        </p>
        <p>
          {tank
            ? 'Kochi has 30 provisional white roof marks across two 200 m crops and one warehouse control. DigitalGlobe is the independent high-resolution input. Satlas and HighResNet use L1C imagery. Compare them with the L1C baselines. The repeated controls copy the 3 February pass eight times. The remaining SR models use L2A.'
            : 'The target is any brick kiln. The same annotated SentinelKilnDB RGB chip supplies each input. We use oriented box centres. The study has no matched high-resolution kiln photograph. Unlabelled objects can also reflect missing annotations.'}{' '}
          The embedded World Imagery map has an unknown date. It never goes into the model or
          scoring pipeline.
        </p>
        <div className="obj-links">
          <a href="https://github.com/nipunbatra/sentinel-lens/blob/main/DETECTION.md">
            Protocol ↗
          </a>
          <a href={tank ? '?lab=tanks' : './talk/#13'}>
            {tank ? 'Eight-date comparison' : 'Kiln gallery'} ↗
          </a>
          <a href="./lab/recall-by-type.csv" download>
            Grouped recall ↓
          </a>
          <a href="./lab/coverage.csv" download>
            Run status ↓
          </a>
        </div>
      </details>
    </section>
  )
}
