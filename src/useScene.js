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
export function usePrediction(site, frame, model, retry) {
  const [state, set] = useState({})
  const key = [site.id, frame?.item, frame?.live, model, retry].join('/')
  useEffect(() => {
    if (!frame) return
    if (results.has(key)) {
      set(results.get(key))
      return
    }
    const id = ++seq
    const cpu = new URLSearchParams(location.search).get('engine') === 'wasm'
    if (!worker)
      worker = new Worker(new URL('./inference.worker.js', import.meta.url), { type: 'module' })
    set({ key, stage: model === 'bicubic' ? 'Resampling' : 'Loading model' })
    const fail = () => {
      set({ key, error: true })
      worker?.terminate()
      worker = null
    }
    worker.onerror = fail
    worker.onmessage = ({ data }) => {
      if (data.id !== id) return
      if (data.stage) {
        set({ key, stage: data.stage })
        return
      }
      if (data.error) {
        console.warn('Inference:', data.error)
        fail()
        return
      }
      const result = { key, ...data }
      if (results.size >= 6) results.delete(results.keys().next().value)
      results.set(key, result)
      set(result)
    }
    const controller = new AbortController()
    async function submit() {
      let cube = frame.cube
      if (usesNir(model) && frame.live) {
        set({ key, stage: 'Reading near-infrared' })
        try {
          cube = await withNir(
            site,
            frame,
            AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
          )
        } catch {
          if (!controller.signal.aborted) set({ key, error: true })
          return
        }
      }
      if (!controller.signal.aborted)
        worker.postMessage({ base: new URL('.', document.baseURI).href, cube, model, id, cpu })
    }
    submit()
    return () => {
      controller.abort()
      if (worker) {
        worker.onmessage = null
        worker.onerror = null
      }
    }
  }, [key, frame, model])
  return state.key === key ? state : {}
}
