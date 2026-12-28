import type { Compound } from '@/contracts/supplements'
import { hasWords, plainWords } from './plainWords'

const FRENCH_ORDER =
  /^(citrate|oxyde|bisglycinate|carbonate|chlorure|gluconate|picolinate|sulfate|fumarate|monohydrate) (?:de |d )?(magnesium|zinc|calcium|fer|potassium|sodium|creatine)/
const FRENCH_WORDS = new Map([
  ['oxyde', 'oxide'],
  ['chlorure', 'chloride'],
  ['fer', 'ferrous'],
])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The chemical form named in the ingredient, when its formula is known.
export function guessCompound(ingredient: string, compounds: Compound[]): Compound | null {
  const text = inEnglish(plainWords(ingredient)).replace(/\b(\w+) glycinate\b/, '$1 bisglycinate')
  return compounds.find(({ name }) => hasWords(text, shortName(name))) ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "citrate de magnesium" is "magnesium citrate".
function inEnglish(text: string): string {
  return text
    .replace(FRENCH_ORDER, '$2 $1')
    .split(' ')
    .map((word) => FRENCH_WORDS.get(word) ?? word)
    .join(' ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The mineral and its form, "magnesium citrate", of "Magnesium citrate (trimagnesium dicitrate, anhydrous)".
function shortName(compound: string): string {
  return plainWords(compound.replace(/\(.*/, '')).split(' ').slice(0, 2).join(' ')
}
