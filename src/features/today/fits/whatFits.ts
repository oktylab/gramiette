export interface Portion {
  name: string
  energy?: number | undefined
  protein?: number | undefined
}

export interface Left {
  energy: number | undefined
  protein: number | undefined
}

const MOST = 3
// With less than this left the day is done.
const DONE_KCAL = 80
const TOLERANCE = 1.05
// From here on protein comes first: people who train run short of it, not of calories.
const MUCH_PROTEIN_G = 15
const WITHOUT_TARGET_KCAL = 400

// Of the foods someone really eats, at their usual portion, the few that fit what is left of the day.
export function whatFits<P extends Portion>(portions: readonly P[], left: Left): P[] {
  const { energy: kcalLeft = Infinity, protein: missing = 0 } = left
  if (kcalLeft < DONE_KCAL) return []
  const names = new Set<string>()
  const fitting = portions.filter(({ name, energy = 0 }) => {
    if (energy <= 0 || energy > kcalLeft * TOLERANCE || names.has(name)) return false
    names.add(name)
    return true
  })
  const rank = missing >= MUCH_PROTEIN_G ? byProtein(missing) : byEnergy(left.energy ?? WITHOUT_TARGET_KCAL)
  return fitting.toSorted((a, b) => rank(b) - rank(a)).slice(0, MOST)
}

// The leanest first. Of two alike it is the one that brings more of what is missing.
const byProtein =
  (missing: number) =>
  ({ energy = 0, protein = 0 }: Portion): number =>
    (protein / energy) * 100 + Math.min(1, protein / missing) * 2

// Closest to using up most of what is left, with a little more for protein.
const byEnergy =
  (kcalLeft: number) =>
  ({ energy = 0, protein = 0 }: Portion): number =>
    (protein / energy) * 5 - Math.abs(energy / kcalLeft - 0.6)
