import type { Heard } from '@/shared/schemas/activity/activityTrack'
import type { KnownReading } from '@/shared/calculations/activity/recording/readingsKnown'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface StepsHeard {
  all: KnownReading[]
  single: KnownReading[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityStepsHeard(heard?: Heard): StepsHeard {
  if (!heard) return { all: [], single: [] }
  const single = heard.stepDetector.t.map((t, i) => ({ t, value: i + 1 }))
  const all: KnownReading[] = []
  for (const one of [...countedIn(heard), ...single].sort((a, b) => a.t - b.t))
    if (one.value > (all.at(-1)?.value ?? 0)) all.push(one)
  return { all, single }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function countedIn({ stepCounter: { t, events }, begins }: Heard): KnownReading[] {
  const sinceBoot = (i: number): number => events[i]?.values[0] ?? 0
  let counted = 0
  return t.map((moment, i) => {
    const before = t[i - 1] ?? Infinity
    const isOn = before <= moment && !begins.some((began) => began > before && began <= moment)
    if (isOn) counted += Math.max(0, sinceBoot(i) - sinceBoot(i - 1))
    return { t: moment, value: counted }
  })
}
