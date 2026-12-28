import { useMemo } from 'react'
import { recipes } from '@/contracts/recipes'
import { savedMeals } from '@/contracts/savedMeals'
import { matches } from '@/domain/matches'
import { useAnswer } from '@/page/api/useAnswer'
import type { Item } from '@/components/food/items'

// The person's saved meals and recipes with these words in their name; none without words.
export function useOwnDishes(words: string): Item[] {
  const meals = useAnswer(savedMeals.list, words ? {} : null).data?.items
  const cooked = useAnswer(recipes.list, words ? {} : null).data?.items
  return useMemo(() => {
    if (!words) return []
    return [
      ...(meals ?? []).filter(({ name }) => matches(name, words)).map((meal): Item => ({ kind: 'meal', meal })),
      ...(cooked ?? []).filter(({ name }) => matches(name, words)).map((recipe): Item => ({ kind: 'recipe', recipe })),
    ]
  }, [words, meals, cooked])
}
