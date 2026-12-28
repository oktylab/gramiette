import { useEffect, useState } from 'react'
import { openThings } from '@/page/gestures/openThings'

const STEPS = ['language', 'body', 'activity', 'goal', 'result'] as const

export type Step = (typeof STEPS)[number]

interface Steps {
  step: Step
  /** its place, from 0 */
  at: number
  count: number
  isFirst: boolean
  /** 1 forward, -1 back: from which side the step comes in */
  way: 1 | -1
  go: (way: 1 | -1) => void
}

// `start` is the place of the first step. Android's Back goes one step back.
export function useSteps(start: number): Steps {
  const [{ at, way }, setPlace] = useState<{ at: number; way: 1 | -1 }>({ at: start, way: 1 })
  const isFirst = at === start

  function go(next: 1 | -1): void {
    setPlace((place) => ({ at: place.at + next, way: next }))
    window.scrollTo({ top: 0 })
  }

  useEffect(() => (isFirst ? undefined : openThings.add(() => go(-1))), [isFirst, at])
  return { step: STEPS[at] ?? 'result', at, count: STEPS.length, isFirst, way, go }
}
