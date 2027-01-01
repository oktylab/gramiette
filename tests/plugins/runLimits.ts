import type { TestProject } from 'vitest/node'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const LOOK_EVERY_MS = 1000

const MOST_BYTES = 8e9

const LONGEST_SILENCE_MS = 60_000

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default function setup({ vitest }: TestProject): () => void {
  let known = ''
  let since = performance.now()
  const watch = setInterval(() => {
    const modules = vitest.state.getTestModules()
    const states = modules.map((module) => module.state()).join()
    if (states !== known) [known, since] = [states, performance.now()]
    const { rss } = process.memoryUsage()
    const isStill = performance.now() - since > LONGEST_SILENCE_MS
    if (rss < MOST_BYTES && !isStill) return
    const why = isStill
      ? `no file of tests was done for ${LONGEST_SILENCE_MS / 1000} seconds`
      : `it took ${(rss / 1e9).toFixed(1)} GB, ${MOST_BYTES / 1e9} at most`
    const open = modules.filter((module) => module.state() === 'pending').map((module) => module.relativeModuleId)
    console.error(
      `\nthe run was ended, because ${why}. A loop without an end is in what one of these runs:\n  ${open.join('\n  ')}`,
    )
    process.exit(1)
  }, LOOK_EVERY_MS)
  watch.unref()
  return () => clearInterval(watch)
}
