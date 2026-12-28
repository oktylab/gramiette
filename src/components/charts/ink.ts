// 0 nothing logged, 1 to 4 how much of the target.
export type Ink = 0 | 1 | 2 | 3 | 4

// The share of the target from which each step is reached.
const STEPS: [from: number, ink: Ink][] = [
  [0.9, 4],
  [0.75, 3],
  [0.5, 2],
]

// Without a target a logged day is the first step.
export function inkOf(value: number | undefined, target: number | undefined, isLogged: boolean): Ink {
  if (!isLogged && !value) return 0
  if (!target || value === undefined) return 1
  const share = value / target
  return STEPS.find(([from]) => share >= from)?.[1] ?? 1
}
