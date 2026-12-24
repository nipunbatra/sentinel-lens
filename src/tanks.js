// The archived study uses S2-NAIP's 9.555 m Web Mercator sampling.
export const SIDE = 48,
  OUT = SIDE * 4
export const frames = { satlas1: 1, satlas4: 4, satlas8: 8, highres8: 8 }
export const modes = { stack: 'Distinct dates', repeat: 'Repeat 3 Feb', reverse: 'Reverse order' }
export function indices(model, mode) {
  const n = frames[model]
  if (!n || !Object.hasOwn(modes, mode)) throw Error('Invalid experiment')
  return Array.from({ length: n }, (_, i) =>
    mode === 'repeat' ? 0 : mode === 'reverse' ? n - 1 - i : i,
  )
}
export function studyInput(stack, model, mode) {
  const step = SIDE * SIDE * 3
  if (stack.length !== step * 8) throw Error('Incomplete Sentinel stack')
  const ids = indices(model, mode)
  const input = new Float32Array(step * ids.length)
  ids.forEach((id, j) => {
    for (let i = 0; i < step; i++) input[j * step + i] = stack[id * step + i] / 255
  })
  return input
}
export function rgba(planes, side) {
  const n = side ** 2
  if (planes.length !== 3 * n) throw Error('Unexpected RGB shape')
  const pixels = new Uint8ClampedArray(n * 4)
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) pixels[i * 4 + c] = 255 * planes[c * n + i]
    pixels[i * 4 + 3] = 255
  }
  return pixels
}

function gray(pixels, side) {
  const result = new Float64Array(side ** 2)
  for (let i = 0; i < result.length; i++)
    result[i] = 0.2126 * pixels[4 * i] + 0.7152 * pixels[4 * i + 1] + 0.0722 * pixels[4 * i + 2]
  return result
}
function sample(y, w, x0, y0) {
  const x = Math.min(w - 1.001, Math.max(0, x0 - 0.5)),
    v = Math.min(w - 1.001, Math.max(0, y0 - 0.5))
  const i = Math.floor(v) * w + Math.floor(x),
    p = x % 1,
    q = v % 1
  return (1 - q) * ((1 - p) * y[i] + p * y[i + 1]) + q * ((1 - p) * y[i + w] + p * y[i + w + 1])
}

// Bilinear intensity baseline for native input. Area weighting for the
// independent 480 px reference. All comparisons use the same 192 px grid.
function luminance(pixels, side) {
  const y = gray(pixels, side)
  if (side === OUT) return y
  const a = new Float64Array(OUT * OUT),
    f = side / OUT
  for (let v = 0; v < OUT; v++)
    for (let u = 0; u < OUT; u++) {
      if (f < 1) {
        a[v * OUT + u] = sample(y, side, (u + 0.5) * f, (v + 0.5) * f)
        continue
      }
      let total = 0
      for (let j = Math.floor(v * f); j < (v + 1) * f; j++)
        for (let i = Math.floor(u * f); i < (u + 1) * f; i++) {
          const dx = Math.min(i + 1, (u + 1) * f) - Math.max(i, u * f)
          const dy = Math.min(j + 1, (v + 1) * f) - Math.max(j, v * f)
          total += y[j * side + i] * dx * dy
        }
      a[v * OUT + u] = total / (f * f)
    }
  return a
}

function blur(a) {
  const kernel = Array.from({ length: 7 }, (_, i) => Math.exp(-0.5 * ((i - 3) / 0.65) ** 2))
  const total = kernel.reduce((x, y) => x + y)
  const b = new Float64Array(a.length)
  for (let i = 0; i < a.length; i++) {
    const x = i % OUT
    for (let j = -3; j <= 3; j++)
      b[x * OUT + Math.floor(i / OUT)] +=
        (kernel[j + 3] * a[i + Math.max(-x, Math.min(OUT - 1 - x, j))]) / total
  }
  return b
}
export function pairs(rows) {
  return rows.flatMap((row, r) =>
    row.slice(1).map((b, i) => {
      const a = row[i]
      return { id: 'ABCDE'[r] + (i + 1), a, b, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }
    }),
  )
}

export function scores(pixels, side, lines) {
  const luma = blur(blur(luminance(pixels, side)))
  return lines.map(({ a, b }) => {
    function dip(dx, dy) {
      const profile = (t) =>
        sample(luma, OUT, a[0] + dx + (b[0] - a[0]) * t, a[1] + dy + (b[1] - a[1]) * t)
      const low = Math.min(...Array.from({ length: 9 }, (_, i) => profile(0.25 + i / 16)))
      return (Math.min(profile(0), profile(1)) - low) / 255
    }
    return {
      value: dip(0, 0),
      shifts: Array.from({ length: 9 }, (_, i) => dip((i % 3) - 1, Math.floor(i / 3) - 1)),
    }
  })
}
export function summary(result, cut) {
  const shifts = Array.from({ length: 9 }, (_, i) => result.filter((r) => r.shifts[i] >= cut).length)
  return { hits: shifts[4], min: Math.min(...shifts), max: Math.max(...shifts) }
}
