import { useEffect, useState } from 'react'
import { SETUP_STEPS, type SetupStepName } from '@/frontend/features/setup/config/setup'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Steps {
  step: SetupStepName
  at: number
  count: number
  isFirst: boolean
  way: 1 | -1
  go: (way: 1 | -1) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useSetupSteps(start: number, hasTarget: boolean): Steps {
  const steps = SETUP_STEPS.filter((name) => name !== 'target' || hasTarget)
  const [place, setPlace] = useState<{ at: number; way: 1 | -1 }>({ at: start, way: 1 })
  const { at, way } = place
  const isFirst = at === start
  function go(next: 1 | -1): void {
    setPlace((before) => ({ at: before.at + next, way: next }))
    window.scrollTo({ top: 0 })
  }
  useEffect(() => (isFirst ? undefined : navigationLayers.add(() => go(-1))), [isFirst, at])
  return { step: steps[at] ?? 'result', at, count: steps.length, isFirst, way, go }
}
