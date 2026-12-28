interface Water {
  /** the time of day now, and the hours to drink in, in minutes */
  minutes: number
  from: number
  to: number
  goalMl: number
  drankMl: number
  behindMl: number
}

// Behind an even pace towards the goal by `behindMl` or more.
export function waterBehind({ minutes, from, to, goalMl, drankMl, behindMl }: Water): boolean {
  if (to <= from || minutes < from || minutes > to || goalMl <= 0 || drankMl >= goalMl) return false
  return (goalMl * (minutes - from)) / (to - from) - drankMl >= behindMl
}
