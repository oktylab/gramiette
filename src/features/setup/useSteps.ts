import { useEffect, useState } from 'react'
import { openThings } from '@/page/gestures/pages/openThings'
import { STEPS } from './useSteps.const'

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
export function useSteps(start: number, hasTarget: boolean): Steps {
  const steps = STEPS.filter((name) => name !== 'target' || hasTarget)
  const [{ at, way }, setPlace] = useState<{ at: number; way: 1 | -1 }>({ at: start, way: 1 })
  const isFirst = at === start

  function go(next: 1 | -1): void {
    setPlace((place) => ({ at: place.at + next, way: next }))
    window.scrollTo({ top: 0 })
  }

  useEffect(() => (isFirst ? undefined : openThings.add(() => go(-1))), [isFirst, at])
  return { step: steps[at] ?? 'result', at, count: steps.length, isFirst, way, go }
}
