import type { MarkMove } from '@/config/markMoves'
import { drip } from './drip'
import { fan } from './fan'
import { knock } from './knock'
import type { MoveKind } from './Move'
import { orbit } from './orbit'
import { pour } from './pour'
import { somersault } from './somersault'
import { swing } from './swing'
import { wave } from './wave'
import { weight } from './weight'
import { wheel } from './wheel'
import { whip } from './whip'

export const MOVES: Record<MarkMove, MoveKind> = {
  whip,
  swing,
  wheel,
  pour,
  weight,
  wave,
  fan,
  somersault,
  drip,
  orbit,
  knock,
}
