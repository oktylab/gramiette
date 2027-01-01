import { queryClient } from '@/frontend/queries/queryClient'
import { queryOnQuiet } from '@/frontend/services/query/queryOnQuiet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityCalm(work: () => void): () => void {
  let touched = 0
  let stopQuiet: (() => void) | undefined
  const over = new AbortController()
  const options = { capture: true, passive: true, signal: over.signal }
  const note = (): void => void (touched = performance.now())
  for (const name of ['pointerdown', 'pointermove', 'pointerup', 'scroll'] as const)
    window.addEventListener(name, note, options)
  function look(): void {
    const left = touched + 900 - performance.now()
    if (touched && left > 0) return void (next = setTimeout(look, left))
    over.abort()
    work()
  }
  let next = setTimeout(() => (stopQuiet = queryOnQuiet(queryClient, look)), 2000)
  return () => {
    clearTimeout(next)
    stopQuiet?.()
    over.abort()
  }
}
