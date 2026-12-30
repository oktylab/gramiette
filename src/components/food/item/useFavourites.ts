import { useMemo } from 'react'
import { favourites } from '@/contracts/favourites'
import { ask } from '@/page/api/request'
import { useAtOnce } from '@/page/api/useAtOnce'
import { useChange } from '@/page/api/useChange'
import { useLater } from '@/page/api/useLater'

export function useFavourites(): Favourites {
  const change = useChange()
  const items = useLater(favourites.list, {})?.items
  const stored = useMemo(() => new Set(items?.map(({ id }) => id)), [items])
  const [ids, tap] = useAtOnce(stored)

  function toggle(foodId: string): void {
    const params = { foodId }
    const star = (): Promise<unknown> => ask(favourites.save, { params })
    const unstar = (): Promise<unknown> => ask(favourites.remove, { params })
    const others = [...ids].filter((id) => id !== foodId)
    if (ids.has(foodId)) tap(new Set(others), foodId, () => change({ changed: favourites, work: unstar }))
    else tap(new Set([...others, foodId]), foodId, () => change({ changed: favourites, work: star }))
  }

  return { ids, toggle }
}

export interface Favourites {
  ids: Set<string>
  toggle: (foodId: string) => void
}
