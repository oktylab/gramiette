// "330.0g", "25 cl" or "250" is only a measure. "1 bar" is a name.
export const isMeasure = (label: string): boolean => /^\d+([.,]\d+)?\s*(g|gr|kg|mg|ml|cl|dl|l)?\.?$/i.test(label.trim())

// What the English labels of the USDA and of packs measure with, in one and in many.
const BY_WEIGHT = ['g', 'grams?', 'kg', 'oz', 'ounces?', 'lb', 'pounds?']
const BY_VOLUME = ['ml', 'l', 'lit(er|re)s?', 'fl', 'cups?', 'tbsp', 'tablespoons?', 'tsp', 'teaspoons?', 'pints?']
const BY_VESSEL = ['quarts?', 'scoop', 'can', 'bottle', 'container', 'package', 'pkg']
// "1 reference serving", "1 NLEA serving"
const BY_RULE = ['reference', 'nlea', 'serving', 'portion']
const MEASURED = new RegExp(`\\b(${[...BY_WEIGHT, ...BY_VOLUME, ...BY_VESSEL, ...BY_RULE].join('|')})\\b`, 'i')

// One of something that people count: "1 egg", "1 medium banana", "1 slice".
export function isPiece(label: string): boolean {
  const [count, ...what] = label.trim().split(/\s+/)
  return count === '1' && what.length > 0 && !MEASURED.test(what.join(' '))
}
