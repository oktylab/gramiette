import type { T } from '@/i18n'

// USDA and Open Food Facts name portions in English. The French word, and the English ones it is for.
const IN_FRENCH = {
  'portion de référence': ['reference serving'],
  // a quick entry was called "entry" in an early version
  portion: ['serving', 'servings', 'entry'],

  tasse: ['cup', 'cups'],
  'c. à s.': ['tbsp', 'tablespoon', 'tablespoons'],
  'c. à c.': ['tsp', 'teaspoon', 'teaspoons'],
  verre: ['glass', 'glasses'],
  bol: ['bowl', 'bowls'],

  bouteille: ['bottle', 'bottles'],
  canette: ['can', 'cans'],
  paquet: ['package', 'packet', 'packets'],
  pot: ['container'],
  barre: ['bar', 'bars'],

  pièce: ['piece', 'pieces', 'pc', 'pcs'],
  tranche: ['slice', 'slices'],
  branche: ['stalk', 'stalks'],
  feuille: ['leaf', 'leaves'],
  gousse: ['clove', 'cloves'],
  œuf: ['egg'],

  dose: ['scoop', 'scoops'],
  gélule: ['capsule', 'capsules'],
  'capsule molle': ['softgel', 'softgels'],
  comprimé: ['tablet', 'tablets'],
  gomme: ['gummy', 'gummies'],

  petit: ['small'],
  moyen: ['medium'],
  gros: ['large'],
  'très gros': ['extra large'],
  entier: ['whole'],
  haché: ['chopped'],
  'en tranches': ['sliced'],
  'en dés': ['diced'],
  cuit: ['cooked'],
}

const FRENCH = new Map(
  Object.entries(IN_FRENCH).flatMap(([french, words]) => words.map((word) => [word, french] as const)),
)
// whole words only, so that names of brands stay as they are; the pairs come before the words in them
const PAIRS = [...FRENCH.keys()].filter((words) => words.includes(' '))
const WORD = new RegExp(String.raw`\b(?:${PAIRS.join('|')}|[a-z]+)\b`, 'gi')

// A portion in the person's language: "1 cup" is "1 tasse" in French.
export function unitWord(label: string, t: T): string {
  if (t('meta.locale') !== 'fr') return label
  return label.replace(WORD, (word) => FRENCH.get(word.toLowerCase()) ?? word)
}
