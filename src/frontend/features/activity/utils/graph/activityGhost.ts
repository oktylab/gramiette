import { ACTIVITY_GHOST } from '@/frontend/features/activity/config/activityGraph'
import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { sum } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ghostWave(share: number, begins = 0): number {
  const { middle, waves } = ACTIVITY_GHOST
  return middle + sum(waves.map((wave) => wave.share * Math.sin(begins + share * wave.turns)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ghostLine(
  begins: number | undefined,
  { from, width, yOf }: { from: number; width: number; yOf: (share: number) => number },
): UiPoint[] {
  const { stepPx } = ACTIVITY_GHOST
  const count = Math.ceil(width / stepPx)
  const all = Array.from({ length: count + 1 }, (_, i) => Math.min(width, i * stepPx)).filter((x) => x > from)
  return all.length ? [from, ...all].map((x) => ({ x, y: yOf(ghostWave(x / width, begins)) })) : []
}
