// The production build divides compressed assets into small, individually
// retryable files. This also works on hosts that ignore HTTP Range requests.
export async function downloadGraph(url, progress, signal, request = fetch) {
  const base = new URL(url)
  async function part(i) {
    const path = new URL(base)
    path.pathname += '.part' + i
    for (let attempt = 0; attempt < 4; attempt++) {
      signal.throwIfAborted()
      try {
        const response = await request(path, {
          signal: AbortSignal.any([signal, AbortSignal.timeout([14000, 22000, 32000, 45000][attempt])]),
        })
        if (!response.ok) throw Error('Missing model part')
        const bytes = new Uint8Array(await response.arrayBuffer())
        if (!bytes.length) throw Error('Empty model part')
        return bytes
      } catch (error) {
        if (signal.aborted || attempt === 3) throw error
      }
    }
  }
  const first = await part(0)
  const count = first[0]
  if (!count || count > 160 || first[1] !== 31 || first[2] !== 139)
    throw Error('Invalid transfer header')
  const pieces = [first.subarray(1)]
  let next = 1,
    received = 1
  progress(Math.floor(100 / count))
  async function consume() {
    while (next < count) {
      const i = next++
      pieces[i] = await part(i)
      progress(Math.floor((100 * ++received) / count))
    }
  }
  await Promise.all(Array.from({ length: 6 }, consume))
  const plain = new Blob(pieces).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(plain).arrayBuffer()
}
