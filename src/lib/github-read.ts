// One bounded retry for interrupted public reads. Never retry rate limits, 404s or a cancelled import.
export async function githubRead(url: string, signal: AbortSignal) {
  signal.throwIfAborted()
  try {
    const response = await fetch(url, { signal })
    if (![502, 503, 504].includes(response.status)) return response
    await response.body?.cancel()
  } catch (e) {
    if (!(e instanceof TypeError)) throw e
  }
  signal.throwIfAborted()
  await new Promise(done => setTimeout(done, 280))
  signal.throwIfAborted()
  return fetch(url, { signal })
}
