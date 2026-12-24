import { W, H, N, S } from './pixels.js'

// Six overlapping 128 x 128 inputs. Keep 96 x 96 output regions with
// 16 or more pixels of context at every interior seam.
export const tileSize = 128
const core = 96
export async function tiled(input, channels, infer) {
  const tile = new Float32Array(channels * tileSize ** 2)
  const result = new Float32Array(channels * N * S * S)
  let index = 0
  for (let top = 0; top < H; top += core)
    for (let left = 0; left < W; left += core) {
      const x = Math.max(0, Math.min(W - tileSize, left - 16))
      const y = Math.max(0, Math.min(H - tileSize, top - 16))
      for (let c = 0; c < channels; c++)
        for (let j = 0; j < tileSize; j++) {
          const start = c * N + (j + y) * W + x
          tile.set(input.subarray(start, start + tileSize), (c * tileSize + j) * tileSize)
        }
      const output = await infer(tile, ++index)
      for (let c = 0; c < channels; c++)
        for (let j = 0; j < core * S; j++) {
          const start = ((c * tileSize + top - y) * S + j) * tileSize * S + (left - x) * S
          result.set(
            output.subarray(start, start + core * S),
            ((c * H + top) * S + j) * W * S + left * S,
          )
        }
    }
  return result
}
