import { downloadGraph } from './weights.js'
import { SIDE, OUT, frames, studyInput, rgba } from './tanks'
import { tiled, tileSize } from './tiles.js'
import { W, H, S, usesNir, isLarge, inputFor, render } from './pixels'
import gpuWasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url'
import cpuWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

const sessions = new Map()
let forceCPU = false,
  runtime
let jobId, cancelled
const report = (stage) => postMessage({ stage, id: jobId })

let transfer
async function asset(url, label = 'Model') {
  // Cache by versioned URL. Private windows may disable the Cache API.
  let store
  try {
    store = await caches.open('sentinel-lens-v1')
    const cached = await store.match(url)
    if (cached) return cached.arrayBuffer()
  } catch {
    store = null
  }
  if (import.meta.env.PROD && typeof DecompressionStream !== 'undefined') {
    transfer = new AbortController()
    try {
      const data = await downloadGraph(url, (p) => report(label + ' · ' + p + '%'), transfer.signal)
      if (store) await store.put(url, new Response(data)).catch(() => {})
      return data
    } finally {
      transfer.abort()
      transfer = null
    }
  }
  const res = await fetch(url)
  if (!res.ok) throw Error('Could not download the inference files.')
  if (store) await store.put(url, res.clone()).catch(() => {})
  return res.arrayBuffer()
}
async function backend(cpu) {
  if (runtime && runtime.cpu === cpu) return runtime
  const gpu = !cpu && !!(await navigator.gpu?.requestAdapter().catch(() => null))
  const [ort, wasm] = await Promise.all([
    gpu ? import('onnxruntime-web/webgpu') : import('onnxruntime-web/wasm'),
    asset(new URL(gpu ? gpuWasm : cpuWasm, import.meta.url).href, 'Runtime'),
  ])
  ort.env.wasm.numThreads = 1
  ort.env.wasm.wasmBinary = wasm
  ort.env.logLevel = 'error'
  runtime = { ort, gpu, cpu }
  return runtime
}
async function predict({ model, base, cpu }, input) {
  try {
    const { ort, gpu } = await backend(cpu || forceCPU)
    const trial = frames[model]
    const id = model + (gpu ? 'gpu' : 'cpu')
    if (!sessions.has(id)) {
      if (trial || isLarge(model)) {
        report(model === 'highres8' ? 'Loading 3 MB' : 'Loading 34 MB')
        for (const [key, session] of sessions) {
          if (trial || key.startsWith('opensr') || key.startsWith('plus')) {
            await session.release()
            sessions.delete(key)
          }
        }
      }
      const weights = await asset(new URL('models/' + model + '.onnx?v=1', base).href)
      report('Preparing model')
      const session = await ort.InferenceSession.create(new Uint8Array(weights), {
        executionProviders: gpu ? ['webgpu', 'wasm'] : ['wasm'],
        graphOptimizationLevel: 'all',
      })
      sessions.set(id, session)
    }
    const provider = gpu ? 'WebGPU' : 'WASM'
    report('Running on ' + provider)
    const start = performance.now()
    const channels = trial ? 3 * trial : usesNir(model) ? 4 : 3
    const session = sessions.get(id)
    async function run(data, w, h) {
      const image = new ort.Tensor('float32', data, [1, channels, h, w])
      let sr
      try {
        const output = await session.run({ [session.inputNames[0]]: image })
        sr = output[session.outputNames[0]]
        if (sr.dims.join() !== [1, trial ? 3 : channels, h * S, w * S].join())
          throw Error('Unexpected model output')
        return sr.data.slice()
      } finally {
        image.dispose()
        sr?.dispose()
      }
    }
    const result = trial
      ? await run(input, SIDE, SIDE)
      : isLarge(model)
        ? await tiled(input, channels, async (tile, step) => {
            if (queued || cancelled === jobId) throw Error('Superseded')
            report(provider + ' · tile ' + step + '/6')
            const part = await run(tile, tileSize, tileSize)
            await new Promise((resolve) => setTimeout(resolve, 0))
            return part
          })
        : await run(input, W, H)
    const pixels = trial ? rgba(result, OUT) : render(input, model, result)
    if (!pixels.some((v, i) => i % 4 !== 3 && v > 0)) throw Error('Invalid output')
    return { pixels, provider, ms: Math.round(performance.now() - start) }
  } catch (e) {
    if (!queued && cancelled !== jobId && !(cpu || forceCPU)) {
      forceCPU = true
      report('Switching to WASM')
      return predict({ model, base, cpu: true }, input)
    }
    throw e
  }
}
let queued,
  busy = false
onmessage = async ({ data }) => {
  if (data.cancel) {
    if (queued?.id === data.cancel) queued = null
    if (jobId === data.cancel) {
      cancelled = jobId
      transfer?.abort()
    }
    return
  }
  queued = data
  transfer?.abort()
  if (busy) return
  busy = true
  while (queued) {
    const job = queued
    jobId = job.id
    queued = null
    try {
      const input = frames[job.model]
        ? studyInput(job.cube, job.model, job.mode)
        : inputFor(job.cube, job.model)
      const result =
        job.model === 'bicubic'
          ? { pixels: render(input, job.model), provider: 'Bicubic' }
          : await predict(job, input)
      postMessage({ id: job.id, ...result }, [result.pixels.buffer])
    } catch (error) {
      postMessage({ id: job.id, error: error.message })
    }
  }
  busy = false
}
