import type { Fmt } from '@/page/format/format'
import { type Line, linesSum } from './line'

interface LinesEnergy {
  text: string
  /** one of them does not say its calories */
  isLeast: boolean
}

// What they have together: "570 kcal", "~570 kcal", or "?" when none of them says.
export function linesEnergy(lines: Line[], fmt: Fmt): LinesEnergy {
  const { totals, flags, count } = linesSum(lines)
  if (count > 0 && totals.energy === undefined) return { text: `? ${fmt.energyUnit}`, isLeast: false }
  const about = lines.some(({ isGuess }) => isGuess) ? '~' : ''
  return { text: about + fmt.energy(totals.energy ?? 0), isLeast: flags.energy === 'partial' }
}
