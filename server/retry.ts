export class Temporary extends Error {
  constructor(public delay = 0) {
    super('Provider interrupted')
  }
}
export async function* resilient(start: () => AsyncGenerator<string>, signal: AbortSignal) {
  let sent = false
  for (let attempt = 0; attempt < 2; attempt++) {
    signal.throwIfAborted()
    try {
      for await (const token of start()) {
        sent = true
        yield token
      }
      return
    } catch (error) {
      signal.throwIfAborted()
      if (attempt || sent || (!(error instanceof Temporary) && !(error instanceof TypeError))) throw error
      const delay = error instanceof Temporary ? error.delay : 0
      if (delay > 4000) throw error
      await new Promise(resolve => setTimeout(resolve, Math.max(delay, 360 + Math.random() * 400)))
    }
  }
}
