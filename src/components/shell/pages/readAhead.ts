import { onQuiet } from '@/page/wait/onQuiet'
import type { ScreenTable } from './ScreenTable'

// Reads the code of all pages, one after the other, while the phone has nothing to do. Answers what calls it off.
export function readAhead(table: ScreenTable): () => void {
  let stop: (() => void) | undefined
  function next(): void {
    const name = table.missing
    // one that fails is read again when somebody opens it
    stop = name === undefined ? undefined : onQuiet(() => void table.load(name).then(next, () => undefined))
  }
  next()
  return () => stop?.()
}
