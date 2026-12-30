import { answers } from '@/page/api/cache/answers'

// So long after the last answer nothing more is expected.
const QUIET_MS = 300

// Once, when the screen stands and nobody waits for anything. Answers what calls it off.
export function onQuiet(work: () => void): () => void {
  let next: ReturnType<typeof setTimeout> | undefined
  function look(before: number): void {
    void answers.arrived().then(() => {
      const came = answers.came()
      if (next === undefined) return
      if (came === before) return work()
      next = setTimeout(() => look(came), QUIET_MS)
    })
  }
  next = setTimeout(() => look(-1), QUIET_MS)
  return () => {
    clearTimeout(next)
    next = undefined
  }
}
