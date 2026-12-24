// Compare only predicted detail inside each native 10 m pixel. Removing the
// local mean prevents a global brightness shift from winning this search.
// No external imagery, Sentinel labels or bicubic are used in this ranking.
import { W, H, S } from './pixels.js'

const side = 16
const nx = W / side
export function findDifferences(outputs, limit = 5) {
  const count = outputs.length
  if (count < 2) return []
  const scores = new Float64Array((nx * H) / side)
  const sum = new Float64Array(S * S)
  const gray = new Float64Array(S * S)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      sum.fill(0)
      let squares = 0
      for (const pixels of outputs) {
        let mean = 0
        for (let j = 0, k = 0; j < S; j++) {
          let i = ((y * S + j) * W + x) * S * 4
          for (let t = 0; t < S; t++, i += 4) {
            const v = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
            gray[k++] = v
            mean += v
          }
        }
        mean /= S * S
        for (let k = 0; k < gray.length; k++) {
          const v = gray[k] - mean
          sum[k] += v
          squares += v * v
        }
      }
      for (let k = 0; k < sum.length; k++) squares -= (sum[k] * sum[k]) / count
      scores[Math.floor(y / side) * nx + Math.floor(x / side)] += Math.max(0, squares)
    }
  }
  const ranked = Array.from(scores, (score, i) => ({ score, u: i % nx, v: Math.floor(i / nx) })).sort(
    (a, b) => b.score - a.score,
  )
  const picks = []
  for (const point of ranked) {
    if (point.score < 1e-5 || picks.length >= limit) break
    if (picks.every((p) => Math.hypot(p.u - point.u, p.v - point.v) >= 2)) picks.push(point)
  }
  return picks.map((p) => ({ x: ((p.u + 0.5) * side) / W, y: ((p.v + 0.5) * side) / H, z: 5 }))
}
