import { FOOD_ICONS, type FoodIcon } from '@/domain/foodIcons'
import { plainText } from '@/domain/plainText'
import file from '@/data/reference/food-words.json'
import { foodIcon } from './foodIcon'

const lists: Partial<Record<FoodIcon, string>>[] = [file.naming, file.deciding, file.shelves]

// The words are written as patterns: "noix ?de coco" and "berr(?:y|ie)" are read as "noix de coco" and "berry".
const plainWord = (word: string): string =>
  word
    .replaceAll(/\[[^\]]*\]\*?/g, '')
    .replaceAll(/\(\?:([^|)]*)[^)]*\)\??/g, '$1')
    .replaceAll(' ?', ' ')
    .replaceAll(/.\?/g, '')
    .trim()

const WORDS = FOOD_ICONS.map((icon) => {
  const words = lists.flatMap((list) => list[icon]?.split(',') ?? []).map(plainWord)
  return { icon, words: [icon, ...words].filter(Boolean) }
})

// The drawings that a typed beginning of a word may mean, in English or French, the best one first.
export function iconsNamed(text: string): FoodIcon[] {
  const typed = plainText(text).trim()
  if (!typed) return []
  const hits = WORDS.map(({ icon, words }) => ({
    icon,
    at: words.findIndex((word) => ` ${word}`.includes(` ${typed}`)),
  }))
    .filter(({ at }) => at >= 0)
    .toSorted((a, b) => a.at - b.at)
    .map(({ icon }) => icon)
  const best = foodIcon(typed)
  // it says "dish" of what it does not know
  const isKnown = best !== 'dish' || hits.includes('dish')
  return isKnown ? [best, ...hits.filter((icon) => icon !== best)] : hits
}
