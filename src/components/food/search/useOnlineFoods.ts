import { useEffect, useState } from 'react'
import type { Food } from '@/contracts/foods'
import { products } from '@/contracts/products'
import type { ApiError } from '@/page/api/ApiError'
import { ask } from '@/page/api/ask'
import { useDebounced } from '@/page/app/useDebounced'

const STOPPED_MS = 600
const FEWEST_LETTERS = 3

interface Search {
  words: string
  /** how often "Try again" was pressed at these words */
  retries: number
}

interface Answer {
  to: Search
  items: Food[]
  error: ApiError | null
  isLoading: boolean
}

export interface OnlineFoods {
  items: Food[]
  /** words were typed that are asked for, or will be when the typing stops */
  isAsking: boolean
  error: ApiError | null
  retry: () => void
}

const isSame = (one: Search | null, other: Search | null): boolean =>
  one?.words === other?.words && one?.retries === other?.retries

// Open Food Facts, asked by itself once the typing stops.
export function useOnlineFoods(typed: string, isAllowed: boolean): OnlineFoods {
  const settled = useDebounced(typed, STOPPED_MS)
  const isWanted = isAllowed && typed.length >= FEWEST_LETTERS
  const words = isWanted && settled === typed ? typed : null
  const [retried, setRetried] = useState<Search | null>(null)
  const retries = retried && retried.words === words ? retried.retries : 0
  const [latest, setLatest] = useState<Answer | null>(null)

  useEffect(() => {
    if (!words) return
    const to = { words, retries }
    let isCurrent = true
    const finish = (found: Partial<Answer>): void =>
      setLatest((now) => (now && isSame(now.to, to) ? { ...now, ...found, isLoading: false } : now))
    // In a turn of its own, because an effect must not draw.
    queueMicrotask(() => isCurrent && setLatest({ to, items: [], error: null, isLoading: true }))
    ask(products.list, { body: { q: words, again: retries > 0 } }).then(
      ({ items }) => finish({ items }),
      // Superseded: newer words are being asked for, so there is nothing to say about these.
      (error: ApiError) => finish(error.code === 'superseded' ? {} : { error }),
    )
    return () => {
      isCurrent = false
    }
  }, [words, retries])

  const answer = words && latest && isSame(latest.to, { words, retries }) ? latest : null
  return {
    items: answer?.items ?? [],
    isAsking: isWanted && (!answer || answer.isLoading),
    error: answer?.error ?? null,
    retry: () => words && setRetried({ words, retries: retries + 1 }),
  }
}
