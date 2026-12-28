import type { SupplementCategory } from '@/domain/supplementCategories'

interface Told {
  name: string
  /** what the source calls this kind of product */
  type: string
  /** the groups its ingredients are in */
  groups: string[]
}

// By what is said of it, the first that fits: a multivitamin with magnesium is a multivitamin.
const BY_WORDS: [SupplementCategory, RegExp][] = [
  ['creatine', /creatine/],
  // an isolate can also be soy isoflavones
  [
    'protein',
    /protein powder|(plant|pea) protein|amino acid\/protein|(whey|casein|isolate).*protein|protein.*(whey|casein|isolate)/s,
  ],
  ['preworkout', /pre-?workout/],
  ['electrolyte', /electrolyte/],
  ['omega3', /omega|fish oil|epa|dha|krill/],
  ['multivitamin', /multi|vitamin (and|&) mineral/],
]
const SINGLE_MINERAL = /magnesium|zinc|calcium|iron|potassium/

export function categoryOfName({ name, type, groups }: Told): SupplementCategory {
  const said = [name, type, ...groups].join(' ').toLowerCase()
  const found = BY_WORDS.find(([, words]) => words.test(said))
  if (found) return found[0]
  // what the source calls a mineral is one, even with a vitamin in its name
  if (/^mineral|\bmineral\b/i.test(type)) return 'mineral'
  if (said.includes('vitamin')) return 'vitamin'
  return SINGLE_MINERAL.test(said) ? 'mineral' : 'other'
}
