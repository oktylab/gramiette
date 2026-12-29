import { energyConfig } from '@/config/settings/energy'
import type { Burn } from '@/contracts/energy'
import { firstGuess, type Person } from '@/rules/energy/burn'
import { type Draft, type Known, personOf } from './draft'

// What the diary has taught about the burn, and the answers it was learnt with.
export interface Learnt {
  burn: Pick<Burn, 'maintenance' | 'sd' | 'guessShare'>
  answers: Draft
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The first guess, or what the diary has taught.
export function burnOf(person: Person, known: Known, learnt?: Learnt | null): { kcal: number; sd: number } {
  return learnt ? burnNow(person, learnt, known) : firstGuess(person, energyConfig(known.settings.energyModel))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The learnt burn, moved by what is answered differently now as far as it still rests on the first guess.
function burnNow(person: Person, { burn, answers }: Learnt, known: Known): { kcal: number; sd: number } {
  const cfg = energyConfig(known.settings.energyModel)
  const before = personOf({ ...answers, weightKg: person.weightKg }, known)
  const moved = before ? firstGuess(person, cfg).kcal - firstGuess(before, cfg).kcal : 0
  return { kcal: Math.round(burn.maintenance + burn.guessShare * moved), sd: burn.sd }
}
