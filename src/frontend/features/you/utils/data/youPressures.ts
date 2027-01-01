import { pressuresFelt } from '@/shared/calculations/activity/height/pressuresFelt'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { mean } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youPressures(fixes: Fixes): Fixes['air'] {
  const felt = pressuresFelt(fixes)
  let k = 0
  return fixes.t.map((second) => {
    const from = k
    while ((felt[k]?.t ?? Infinity) <= second) k++
    return k > from ? mean(felt.slice(from, k).map(({ value }) => value)) : null
  })
}
