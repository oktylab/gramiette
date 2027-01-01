import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { FOOD_SEARCH } from '@/frontend/config/foods/foodSearch'
import { useAppDebounced } from '@/frontend/hooks/app/useAppDebounced'
import { foodMutations } from '@/frontend/queries/foodMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodWords {
  q: string
  setQ: (text: string) => void
  typed: string
  text: string
  words: string
  remember: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodWords(initial: string): FoodWords {
  const [q, setQ] = useState(initial)
  const typed = q.trim()
  const settled = useAppDebounced(typed, 180)
  const text = typed ? settled : ''
  const { fewestLettersHere: fewest } = FOOD_SEARCH
  const words = Math.min(typed.length, text.length) >= fewest ? text : ''

  const { mutate } = useMutation(foodMutations.remember())

  function remember(): void {
    if (text.length >= fewest) mutate(text)
  }

  return { q, setQ, typed, text, words, remember }
}
