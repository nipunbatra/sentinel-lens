// Only resume immutable Earth Search COGs. Keep received bytes while retrying
// the tail. S3 can shorten the final range at EOF.
export async function readRange(url, headers, signal, request = fetch) {
  const match = /^bytes=(\d+)-(\d+)$/.exec(headers.Range)
  if (!match) throw Error('Expected a single byte range')
  const start = Number(match[1]),
    end = Number(match[2])
  if (end < start || end - start > 32 * 1024 * 1024) throw Error('Invalid COG range')
  const buffer = new Uint8Array(end - start + 1)
  let written = 0,
    size = buffer.length,
    metadata
  for (let attempt = 0; attempt < 4; attempt++) {
    signal.throwIfAborted()
    try {
      const timeout = AbortSignal.timeout([8500, 10500, 12000, 16000][attempt])
      const res = await request(url, {
        headers: { ...headers, Range: 'bytes=' + (start + written) + '-' + end },
        signal: AbortSignal.any([signal, timeout]),
      })
      if (res.status !== 206) {
        await res.body?.cancel()
        throw Error('Byte range unavailable')
      }
      metadata ??= res.headers
      const length = Number(res.headers.get('Content-Length'))
      if (length > 0) size = Math.min(size, written + length)
      const reader = res.body.getReader()
      try {
        while (written < size) {
          const { value, done } = await reader.read()
          if (done) break
          buffer.set(value, written)
          written += value.byteLength
        }
      } finally {
        reader.releaseLock()
      }
      if (written !== size) throw Error('Incomplete range')
      const data = written === buffer.length ? buffer.buffer : buffer.slice(0, written).buffer
      return {
        ok: true,
        status: 206,
        getHeader: (name) => metadata.get(name),
        getData: async () => data,
      }
    } catch (e) {
      signal.throwIfAborted()
      if (attempt === 3) throw e
    }
  }
}
