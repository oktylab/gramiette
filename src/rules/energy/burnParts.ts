interface DayBurn {
  kcal: number
  resting: { kcal: number }
  recorded: { kcal: number } | null
}

export interface BurnParts {
  resting: number
  activities: number
  /** the rest of the day: standing, housework, digesting */
  day: number
}

// A day's burn in three. Null without recorded activities, and when a low burn leaves nothing for the rest of the day.
export function burnParts({ kcal, resting, recorded }: DayBurn): BurnParts | null {
  if (!recorded?.kcal) return null
  const day = kcal - resting.kcal - recorded.kcal
  return day > 0 ? { resting: resting.kcal, activities: recorded.kcal, day } : null
}
