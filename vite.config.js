import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

// Keep the original files for simple hosts, reproducibility, and older browsers.
const parts = {
  name: 'package-inference-assets',
  apply: 'build',
  writeBundle({ dir }) {
    if (!dir) return
    for (const folder of ['assets', 'models']) {
      const root = join(dir, folder)
      for (const file of readdirSync(root)) {
        if (!/\.(wasm|onnx)$/.test(file)) continue
        const path = join(root, file)
        const data = gzipSync(readFileSync(path), { level: 6 })
        const step = 512 * 1024,
          count = Math.ceil(data.length / step)
        if (count > 160) throw Error('Inference asset too large')
        for (let i = 0; i < count; i++) {
          const bytes = data.subarray(i * step, (i + 1) * step)
          writeFileSync(path + '.part' + i, i ? bytes : Buffer.concat([Buffer.from([count]), bytes]))
        }
      }
    }
  },
}
export default defineConfig({
  base: './',
  build: { license: { fileName: 'third-party.md' } },
  plugins: [react(), tailwindcss(), parts],
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
})
