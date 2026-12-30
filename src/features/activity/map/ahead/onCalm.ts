import { onQuiet } from '@/page/wait/onQuiet'

// The page that opened first, and those beside it, are drawn by then.
const AFTER_MS = 2000
// So long after the last touch a finger is likely to rest.
const REST_MS = 900

// Once the app stands, waits for nothing, and no finger is on it. For work that holds up the whole phone for a moment.
// Answers what calls it off.
export function onCalm(work: () => void): () => void {
  let touched = 0
  let stopQuiet: (() => void) | undefined
  const over = new AbortController()
  const options = { capture: true, passive: true, signal: over.signal }
  const note = (): void => void (touched = performance.now())
  for (const name of ['pointerdown', 'pointermove', 'pointerup', 'scroll'] as const)
    window.addEventListener(name, note, options)
  function look(): void {
    const left = touched + REST_MS - performance.now()
    if (touched && left > 0) return void (next = setTimeout(look, left))
    over.abort()
    work()
  }
  let next = setTimeout(() => (stopQuiet = onQuiet(look)), AFTER_MS)
  return () => {
    clearTimeout(next)
    stopQuiet?.()
    over.abort()
  }
}
