import { type RefObject, useRef, useState } from 'react'
import { type FoodSearch, useFoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import { useUiLayer } from '@/frontend/hooks/ui/useUiLayer'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddSearch {
  search: FoodSearch
  field: RefObject<HTMLInputElement | null>
  isSearching: boolean
  begin: () => void
  leave: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useAddSearch(words: string): AddSearch {
  const search = useFoodSearch(words)
  const field = useRef<HTMLInputElement>(null)
  const [isSearching, setIsSearching] = useState(false)

  function leave(): void {
    setIsSearching(false)
    search.setQ('')
    field.current?.blur()
  }

  useUiLayer(isSearching, leave)
  return { search, field, isSearching, begin: () => setIsSearching(true), leave }
}
