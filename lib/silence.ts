/**
 * Ends a connection on which nothing has arrived for this long. Browsers and servers don't always notice that a
 * connection has died. Without a limit, a chat would then wait forever.
 */
export function limitSilence(milliseconds: number) {
  const connection = new AbortController()
  const startTimer = () => setTimeout(() => connection.abort(), milliseconds)
  let timer = startTimer()

  return {
    signal: connection.signal,
    /** To be called whenever something arrives. */
    heard: () => {
      clearTimeout(timer)
      timer = startTimer()
    },
    /** To be called at the end. */
    stop: () => clearTimeout(timer),
  }
}
