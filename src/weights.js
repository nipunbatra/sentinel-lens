// Read the larger graphs in bounded requests so an interrupted transfer only
// repeats a small part. A static server without Range support returns 200.
export async function downloadGraph(url, progress, signal, request = fetch) {
  const step = 1024 * 1024
  let next = 0,
    received = 0,
    output
  async function chunk(start) {
    const end = output ? Math.min(start + step, output.length) - 1 : step - 1
    for (let attempt = 0; attempt < 4; attempt++) {
      signal.throwIfAborted()
      try {
        const res = await request(url, {
          headers: { Range: 'bytes=' + start + '-' + end },
          signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]),
        })
        if (start === 0 && res.status === 200) {
          output = new Uint8Array(await res.arrayBuffer())
          next = output.length
          return
        }
        const h = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(res.headers.get('Content-Range') || '')
        if (
          res.status !== 206 ||
          !h ||
          +h[1] !== start ||
          +h[2] !== end ||
          +h[3] > 64 * step ||
          +h[3] < end + 1 ||
          (output && output.length !== +h[3])
        ) {
          await res.body?.cancel()
          throw Error('Unexpected model byte range')
        }
        const bytes = new Uint8Array(await res.arrayBuffer())
        if (bytes.length !== end - start + 1) throw Error('Incomplete model part')
        output ??= new Uint8Array(+h[3])
        output.set(bytes, start)
        received += bytes.length
        progress(Math.round((100 * received) / output.length))
        return
      } catch (e) {
        if (attempt === 3 || signal.aborted) throw e
      }
    }
  }
  next = step
  await chunk(0)
  async function consume() {
    while (next < output.length) {
      const pos = next
      next += step
      await chunk(pos)
    }
  }
  await Promise.all(Array.from({ length: 5 }, consume))
  return output.buffer
}
