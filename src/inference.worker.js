import { W, H, S, inputFor, render } from './pixels'
import gpuWasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url'
import cpuWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

const sessions = new Map()
let forceCPU = false,
  runtime
const report = (stage) => postMessage({ stage })

async function asset(url) {
  // Cache by versioned URL. Private windows may disable the Cache API.
  let store
  try {
    store = await caches.open('sentinel-lens-v1')
    const cached = await store.match(url)
    if (cached) return cached.arrayBuffer()
  } catch {
    store = null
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
    asset(new URL(gpu ? gpuWasm : cpuWasm, import.meta.url).href),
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
    const id = model + (gpu ? 'gpu' : 'cpu')
    if (!sessions.has(id)) {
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
    const channels = model === 'sen2sr' ? 4 : 3
    const image = new ort.Tensor('float32', input, [1, channels, H, W])
    const session = sessions.get(id)
    const output = await session.run({ [session.inputNames[0]]: image })
    const sr = output[session.outputNames[0]]
    if (sr.dims.join() !== [1, channels, H * S, W * S].join()) throw Error('Unexpected model output')
    const pixels = render(input, model, sr.data)
    image.dispose()
    sr.dispose()
    if (!pixels.some((v, i) => i % 4 !== 3 && v > 0)) throw Error('Invalid output')
    return { pixels, provider, ms: Math.round(performance.now() - start) }
  } catch (e) {
    if (!(cpu || forceCPU)) {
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
  queued = data
  if (busy) return
  busy = true
  while (queued) {
    const job = queued
    queued = null
    try {
      const input = inputFor(job.cube, job.model)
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
