import type { Compound } from '@/config/compounds'

// Standard atomic weights (IUPAC), g per mol.
const WEIGHTS = new Map([
  ['H', 1.008],
  ['C', 12.011],
  ['N', 14.007],
  ['O', 15.999],
  ['Na', 22.99],
  ['Mg', 24.305],
  ['S', 32.06],
  ['Cl', 35.45],
  ['K', 39.098],
  ['Ca', 40.078],
  ['Fe', 55.845],
  ['Zn', 65.38],
])
// An atom with its count, or the brackets around a group and the count behind them. Water stands behind a dot.
const PIECE = /([A-Z][a-z]?)(\d*)|\(([^)]+)\)(\d*)/g

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How much of the weight of a compound is its nutrient, 0 to 1.
export function nutrientShare({ formula, part }: Pick<Compound, 'formula' | 'part'>): number {
  const whole = atomsIn(formula)
  const nutrient = atomsIn(part)
  // as often as its atoms are there
  const times = Math.min(...[...nutrient].map(([atom, count]) => Math.floor((whole.get(atom) ?? 0) / count)))
  return (times * weightOf(nutrient)) / weightOf(whole)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of 'Ca3(C6H5O7)2·4H2O': Ca 3, C 12, H 18, O 18.
export function atomsIn(formula: string): Map<string, number> {
  const atoms = new Map<string, number>()
  const add = (piece: string, times: number): void => {
    for (const [, atom, count, group, repeats] of piece.matchAll(PIECE)) {
      if (group) add(group, times * Number(repeats || 1))
      else if (atom) atoms.set(atom, (atoms.get(atom) ?? 0) + times * Number(count || 1))
    }
  }
  for (const molecule of formula.split('·')) add(molecule.replace(/^\d+/, ''), parseInt(molecule, 10) || 1)
  return atoms
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function weightOf(atoms: Map<string, number>): number {
  let weight = 0
  for (const [atom, count] of atoms) weight += count * (WEIGHTS.get(atom) ?? NaN)
  return weight
}
