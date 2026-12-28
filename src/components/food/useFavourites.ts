import { useMemo } from 'react'
import { favourites } from '@/contracts/favourites'
import type { LoggedFood } from '@/contracts/foods'
import type { ApiError } from '@/page/api/ApiError'
import { ask } from '@/page/api/ask'
import { useAnswer } from '@/page/api/useAnswer'
import { useAtOnce } from '@/page/api/useAtOnce'
import { useChange } from '@/page/api/useChange'

export interface Favourites {
  /** undefined until they are here */
  items: LoggedFood[] | undefined
  ids: Set<string>
  toggle: (foodId: string) => void
  error: ApiError | null
  reload: () => Promise<void>
}

export function useFavourites(): Favourites {
  const change = useChange()
  const { data, error, reload } = useAnswer(favourites.list, {})
  const items = data?.items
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

  return { items, ids, toggle, error, reload }
}
