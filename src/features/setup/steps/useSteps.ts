import { useEffect, useState } from 'react'
import { openThings } from '@/page/gestures/pages/openThings'

const STEPS = ['welcome', 'sex', 'birth', 'height', 'weight', 'day', 'training', 'goal', 'target', 'result'] as const

export type Step = (typeof STEPS)[number]

interface Steps {
  step: Step
  at: number
  count: number
  isFirst: boolean
  way: 1 | -1
  go: (way: 1 | -1) => void
}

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
