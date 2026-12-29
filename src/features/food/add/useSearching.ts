import { type RefObject, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { type FoodSearch, useFoodSearch } from '@/components/food'
import { useBackStep } from './useBackStep'

interface Searching {
  search: FoodSearch
  field: RefObject<HTMLInputElement | null>
  isSearching: boolean
  begin: () => void
  leave: () => void
}

// The search, and whether somebody is at its field. Leaving empties it, and the phone's Back leaves it first.
export function useSearching(): Searching {
  const search = useFoodSearch({ initial: useSearchParams().get('q') ?? '' })
  const field = useRef<HTMLInputElement>(null)
  const [isSearching, setSearching] = useState(false)

  function leave(): void {
    setSearching(false)
    search.setQ('')
    field.current?.blur()
  }

  useBackStep(isSearching, leave)
  return { search, field, isSearching, begin: () => setSearching(true), leave }
}
