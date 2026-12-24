import lowpass from './filter.json' with { type: 'json' }
export const W = 288,
  H = 192,
  N = W * H,
  S = 4
const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x))

// Every frame uses the same transfer curve, including the network display.
export function display(x) {
  return Math.round(255 * clamp((x - 0.018) / 0.263) ** 0.76)
}
export function original(data) {
  const rgba = new Uint8ClampedArray(N * 4)
  for (let j = 0; j < N; j++) {
    for (let c = 0; c < 3; c++) rgba[j * 4 + c] = display(data[c * N + j] / 10000)
    rgba[j * 4 + 3] = 255
  }
  return rgba
}
export const usesNir = (model) => model === 'sen2sr' || model === 'opensr'
export const isLarge = (model) => model === 'plus' || model === 'opensr'
export function inputFor(data, model) {
  if (usesNir(model)) {
    if (data.length !== 4 * N) throw Error('This model requires the near-infrared band.')
    return Float32Array.from(data, (x) => x / 10000)
  }
  return Float32Array.from(data.subarray(0, 3 * N), (x) => display(x / 10000) / 255)
}
// Catmull–Rom resampling with normalized boundary weights, like antialiased
// bicubic interpolation in the SEN2SR reference implementation.
function cubic(x) {
  x = Math.abs(x)
  if (x < 1) return 1 - 2.5 * x * x + 1.5 * x * x * x
  return x < 2 ? 2 - 4 * x + 2.5 * x * x - 0.5 * x * x * x : 0
}
function axis(size) {
  return Array.from({ length: size * S }, (_, i) => {
    const p = (i + 0.5) / S - 0.5,
      first = Math.max(0, Math.floor(p) - 1)
    const weights = []
    for (let j = first; j <= Math.min(size - 1, Math.floor(p) + 2); j++) weights.push(cubic(p - j))
    const sum = weights.reduce((a, b) => a + b)
    return { first, weights: weights.map((w) => w / sum) }
  })
}
const tx = axis(W),
  ty = axis(H)
function interpolate(src) {
  const w = W * S,
    h = H * S,
    t = new Float32Array(w * H),
    out = new Float32Array(w * h)
  for (let x = 0; x < w; x++) {
    const { first, weights } = tx[x]
    for (let y = 0; y < H; y++) {
      let v = 0
      for (let k = 0; k < weights.length; k++) v += src[y * W + first + k] * weights[k]
      t[y * w + x] = v
    }
  }
  for (let y = 0; y < h; y++) {
    const { first, weights } = ty[y]
    for (let x = 0; x < w; x++) {
      let v = 0
      for (let k = 0; k < weights.length; k++) v += t[(first + k) * w + x] * weights[k]
      out[y * w + x] = v
    }
  }
  return out
}
// The published frequency mask is separable. Apply the equivalent spatial
// filter to bicubic minus predicted reflectance, clamping at image edges.
function smooth(a, width, height) {
  const b = new Float32Array(a.length)
  for (let x = 0; x < width; x++) {
    for (let k = -12; k <= 12; k++) {
      const from = clamp(x + k, 0, width - 1),
        wk = lowpass[k + 12]
      for (let y = 0; y < height; y++) b[x * height + y] += a[y * width + from] * wk
    }
  }
  return b
}
export function constrain(src, pred) {
  const diff = interpolate(src)
  for (let j = 0; j < diff.length; j++) diff[j] -= Math.max(0, pred[j])
  const corr = smooth(smooth(diff, W * S, H * S), H * S, W * S)
  for (let j = 0; j < diff.length; j++) corr[j] += Math.max(0, pred[j])
  return corr
}
// With zero blur and unit relaxation, one update suffices to make
// each predicted 4x4 block average to its measured low-res value.
export function backProject(plane, pred) {
  const corrected = new Float32Array(pred)
  const w = W * S
  for (let i = 0; i < N; i++) {
    const start = (Math.floor(i / W) * w + (i % W)) * S
    let sum = 0
    for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) sum += pred[start + j * w + k]
    const delta = plane[i] - sum / (S * S)
    for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) corrected[start + j * w + k] += delta
  }
  return corrected
}
export function render(input, model, output) {
  const m = N * S * S,
    pixels = new Uint8ClampedArray(m * 4)
  for (let c = 0; c < 3; c++) {
    const plane = input.subarray(c * N, (c + 1) * N),
      pred = output?.subarray(c * m, (c + 1) * m)
    const sr =
      model === 'sen2sr'
        ? constrain(plane, pred)
        : model === 'opensr'
          ? backProject(plane, pred)
          : model === 'bicubic'
            ? interpolate(plane)
            : pred
    for (let j = 0; j < m; j++) pixels[4 * j + c] = usesNir(model) ? display(sr[j]) : 255 * sr[j]
  }
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255
  return pixels
}
