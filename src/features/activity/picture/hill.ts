import type { MillLeg } from '@/domain/activity'

interface Scale {
  x: (seconds: number) => number
  y: (kmh: number) => number
}

export interface Hill {
  /** down to the ground */
  area: string
  edge: string
}

// The speeds as steps, each as long as it lasted.
export function hill(legs: MillLeg[], seconds: number, { x, y }: Scale): Hill {
  const at = (px: number): string => px.toFixed(1)
  const steps = legs
    .filter((leg) => leg.at <= seconds)
    .flatMap((leg, i, shown) => {
      const until = shown[i + 1]?.at ?? seconds
      return [`${at(x(leg.at))} ${at(y(leg.kmh))}`, `${at(x(until))} ${at(y(leg.kmh))}`]
    })
  if (!steps.length) return { area: '', edge: '' }
  const edge = `M${steps.join('L')}`
  return { edge, area: `${edge}L${at(x(seconds))} ${at(y(0))}L${at(x(0))} ${at(y(0))}Z` }
}
