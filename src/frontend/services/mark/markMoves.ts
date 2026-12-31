import type { MarkMoveName } from '@/frontend/config/mark/markMotion'
import { markDrip } from './markDrip'
import { markFan } from './markFan'
import { markKnock } from './markKnock'
import type { MarkMove } from './markMove'
import { markOrbit } from './markOrbit'
import { markPour } from './markPour'
import { markSomersault } from './markSomersault'
import { markSwing } from './markSwing'
import { markWave } from './markWave'
import { markWeight } from './markWeight'
import { markWheel } from './markWheel'
import { markWhip } from './markWhip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const markMoves = (): Record<MarkMoveName, () => MarkMove> => ({
  whip: markWhip,
  swing: markSwing,
  wheel: markWheel,
  pour: markPour,
  weight: markWeight,
  wave: markWave,
  fan: markFan,
  somersault: markSomersault,
  drip: markDrip,
  orbit: markOrbit,
  knock: markKnock,
})
