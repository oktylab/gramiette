// No further away than the values are high.
export function isNear(goal: number, drawn: number[], least: number): boolean {
  if (!drawn.length) return true
  const [low, high] = [Math.min(...drawn), Math.max(...drawn)]
  return Math.max(low - goal, goal - high) <= Math.max(high - low, least)
}
