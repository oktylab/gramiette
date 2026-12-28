import type { EnergyConfig } from '@/config/settings/energy'

interface Shown {
  /** what the engine still misses */
  needs: { loggedDays: number; weighIns: number }
  points: { intake: number | null; scaleKg: number | null }[]
}

interface BurnBasis {
  /** the diary has taught the burn: it is no first estimate any more */
  isLearnt: boolean
  /** of the days and weigh-ins it takes */
  loggedDays: number
  weighIns: number
}

// The engine counts what is recent. What was learnt before a break stays learnt, so the whole time shown counts here too.
export function burnBasis(
  energy: Shown | null,
  { needDays, needWeighIns }: Pick<EnergyConfig, 'needDays' | 'needWeighIns'>,
): BurnBasis {
  if (!energy) return { isLearnt: false, loggedDays: 0, weighIns: 0 }
  const { needs, points } = energy
  const has = (key: 'intake' | 'scaleKg', least: number): boolean =>
    points.filter((point) => point[key] !== null).length >= least
  const isRecent = needs.loggedDays === 0 && needs.weighIns === 0
  return {
    isLearnt: isRecent || (has('intake', needDays) && has('scaleKg', needWeighIns)),
    loggedDays: needDays - needs.loggedDays,
    weighIns: needWeighIns - needs.weighIns,
  }
}
