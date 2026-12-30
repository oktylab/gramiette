// The place of the line whose number is nearest to one of the phone.
export function nearestStep(at: number[], id: number): number {
  let best = 0
  for (const [step, one] of at.entries()) if (Math.abs(one - id) < Math.abs((at[best] ?? 0) - id)) best = step
  return best
}
