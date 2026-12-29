import { useMemo } from 'react'
import { recipes } from '@/contracts/recipes'
import { matches } from '@/domain/matches'
import { useAnswer } from '@/page/api/useAnswer'
import type { Item } from '@/components/food/item/items'

// The person's recipes with these words in their name; none without words.
export function useOwnDishes(words: string): Item[] {
  const cooked = useAnswer(recipes.list, words ? {} : null).data?.items
  return useMemo(() => {
    if (!words) return []
    return (cooked ?? []).filter(({ name }) => matches(name, words)).map((recipe) => ({ kind: 'recipe', recipe }))
  }, [words, cooked])
}
