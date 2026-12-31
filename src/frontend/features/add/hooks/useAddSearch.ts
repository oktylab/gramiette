import { type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react'
import { type FoodSearch, useFoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'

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

  const stepBack = useEffectEvent(leave)
  useEffect(() => (isSearching ? navigationLayers.add(() => stepBack()) : undefined), [isSearching])
  return { search, field, isSearching, begin: () => setIsSearching(true), leave }
}
