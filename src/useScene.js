import { useEffect, useRef, useState } from 'react'
import { catalog, load, withNir } from './imagery'
import { original, usesNir } from './pixels'

export function useScene(site, guided) {
  const [frame, setFrame] = useState(null)
  const [dates, setDates] = useState(site.dates)
  const [pending, setPending] = useState('Checking catalog')
  const [message, setMessage] = useState('')
  const [revision, setRevision] = useState(0)
  const active = useRef(null)
  function start() {
    active.current?.abort()
    active.current = new AbortController()
    setMessage('')
    return active.current.signal
  }
  function progress(done) {
    setPending('Reading RGB · ' + done + '/3')
  }
  function show(entry) {
    setFrame({ ...entry, pixels: original(entry.cube) })
  }
  useEffect(() => {
    const signal = start()
    let saved
    const example = guided && !revision
    setPending('Checking catalog')
    const preview = !site.dates.length
      ? Promise.resolve()
      : load(site, example ? site.dates[0] : site.dates.at(-1), signal)
          .then((entry) => {
            if (!signal.aborted) {
              saved = entry
              show(entry)
            }
          })
          .catch(() => {})
    // Published examples open on their cited acquisition. Refresh opts in to a new search.
    if (site.study && !revision) {
      setPending('Opening study snapshot')
      preview.then(() => {
        if (signal.aborted) return
        if (!saved) setMessage('Study image unavailable. Refresh to check the live catalog.')
        setPending('')
      })
      return () => active.current?.abort()
    }
    async function refresh() {
      try {
        const recent = await catalog(site, AbortSignal.any([signal, AbortSignal.timeout(18000)]))
        if (signal.aborted) return
        const map = new Map([...site.dates, ...recent].map((x) => [x.date, x]))
        setDates([...map.values()].sort((a, b) => a.date.localeCompare(b.date)))
        await preview
        if (example && saved) return
        if (site.custom && !recent.length) {
          setMessage('No recent Sentinel-2 tile covers this whole patch. Try a nearby location on land.')
          return
        }
        const candidates = recent
          .filter((d) => d.tileCloud <= 40)
          .reverse()
          .slice(0, 6)
        if (site.custom && candidates.length < 6) {
          const cloudy = recent.filter((d) => d.tileCloud > 40).sort((a, b) => a.tileCloud - b.tileCloud)
          candidates.push(...cloudy.slice(0, 6 - candidates.length))
        }
        const budget = AbortSignal.timeout(120000)
        let cloudy = false
        for (const d of candidates) {
          if (signal.aborted) return
          if (saved && d.date < saved.date) break
          setPending('Checking clouds · ' + d.date)
          const deadline = AbortSignal.timeout(90000)
          try {
            const entry = await load(
              site,
              d,
              AbortSignal.any([signal, deadline, budget]),
              true,
              progress,
            )
            if (!signal.aborted) show(entry)
            return
          } catch (err) {
            if (err.message === 'Clouds') cloudy = true
            if (deadline.aborted || budget.aborted || err.name === 'TimeoutError') break
          }
        }
        if (!signal.aborted)
          setMessage(
            saved
              ? 'No usable recent scene loaded. Showing the saved snapshot.'
              : cloudy
                ? 'Cloud or shadow obscured the recent passes we checked. Choose a date below to view one anyway.'
                : 'Could not read a complete pass from S3. Try another date below or move the patch.',
          )
      } catch {
        await preview
        if (!signal.aborted)
          setMessage(
            saved
              ? 'Live catalog unavailable. Showing the saved snapshot.'
              : 'The live catalog is unavailable. Check your connection and try again.',
          )
      } finally {
        if (!signal.aborted) setPending('')
      }
    }
    refresh()
    return () => active.current?.abort()
  }, [site, revision, guided])

  async function select(d) {
    const signal = start()
    setPending(d.assets ? 'Reading Sentinel-2' : 'Opening snapshot')
    try {
      const entry = await load(
        site,
        d,
        AbortSignal.any([signal, AbortSignal.timeout(90000)]),
        false,
        progress,
      )
      if (!signal.aborted) show(entry)
    } catch {
      if (signal.aborted) return
      const backup = site.dates.find((x) => x.item === d.item)
      if (backup) {
        try {
          const entry = await load(site, backup, signal)
          if (!signal.aborted) {
            show(entry)
            setMessage('S3 unavailable. Showing the same acquisition from the archive.')
          }
          return
        } catch {}
      }
      if (!signal.aborted)
        setMessage(
          frame
            ? 'Could not load that pass. The displayed date is unchanged.'
            : 'Could not read that pass. Try another date or move the patch.',
        )
    } finally {
      if (!signal.aborted) setPending('')
    }
  }
  return { frame, dates, pending, message, select, refresh: () => setRevision((n) => n + 1) }
}

let worker,
  seq = 0
const results = new Map()

// One worker owns the ONNX sessions. Schedule only one outstanding request,
// regardless of how many layers the current view needs.
export function infer(model, cube, signal, stage, mode) {
  if (!worker) worker = new Worker(new URL('./inference.worker.js', import.meta.url), { type: 'module' })
  const current = worker,
    id = ++seq
  return new Promise((resolve, reject) => {
    function cleanup() {
      signal.removeEventListener('abort', cancel)
      current.onmessage = null
      current.onerror = null
    }
    function cancel() {
      cleanup()
      current.postMessage({ cancel: id })
      reject(signal.reason)
    }
    function fail() {
      cleanup()
      current.terminate()
      worker = null
      reject(Error('Inference failed'))
    }
    current.onerror = fail
    current.onmessage = ({ data }) => {
      if (data.id !== id) return
      if (data.stage) return stage(data.stage)
      if (data.error) {
        console.warn('Inference:', data.error)
        fail()
        return
      }
      cleanup()
      resolve(data)
    }
    signal.addEventListener('abort', cancel, { once: true })
    current.postMessage({
      base: new URL('.', document.baseURI).href,
      cube,
      mode,
      model,
      id,
      cpu: new URLSearchParams(location.search).get('engine') === 'wasm',
    })
  })
}

export function usePredictions(site, frame, models, retry) {
  const [state, set] = useState({})
  const frameKey = [site.id, frame?.item, frame?.live].join('/')
  const plan = [...new Set(models.filter(Boolean))].join(',')
  useEffect(() => {
    if (!frame) return
    const controller = new AbortController()
    const { signal } = controller
    const keys = plan.split(',')
    const layers = {}
    for (const id of keys) {
      const cached = results.get(frameKey + '/' + id)
      if (cached) layers[id] = cached
    }
    function publish() {
      if (!signal.aborted) set({ frameKey, layers: { ...layers } })
    }
    publish()
    // One near-infrared read serves both satellite networks. Fetch it
    // while the first RGB predictions are running.
    const needsBand = frame.live && keys.some((k) => !layers[k] && usesNir(k))
    const nir = needsBand
      ? withNir(site, frame, AbortSignal.any([signal, AbortSignal.timeout(60000)])).catch(() => null)
      : null
    async function run() {
      for (const model of keys) {
        if (signal.aborted) return
        if (layers[model]) continue
        const stage = (value) => {
          layers[model] = { stage: value }
          publish()
        }
        try {
          let cube = frame.cube
          if (usesNir(model) && nir) {
            stage('Reading near-infrared')
            cube = await nir
            if (signal.aborted) return
            if (!cube) throw Error('Near-infrared unavailable')
          }
          stage(model === 'bicubic' ? 'Resampling' : 'Loading model')
          const result = await infer(model, cube, signal, stage)
          if (signal.aborted) return
          layers[model] = result
          if (results.size >= 14) results.delete(results.keys().next().value)
          results.set(frameKey + '/' + model, result)
        } catch (err) {
          if (signal.aborted) return
          layers[model] = { error: true, reason: err.message }
        }
        publish()
      }
    }
    run()
    return () => controller.abort()
  }, [site, frame, frameKey, plan, retry])
  return state.frameKey === frameKey ? state.layers : {}
}
