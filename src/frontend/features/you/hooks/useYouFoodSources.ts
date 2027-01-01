import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { SourceInfo } from '@/shared/config/foods/foodSources'
import { useApp } from '@/frontend/hooks/app/useApp'
import { foodMutations } from '@/frontend/queries/foodMutations'
import { profileQueries } from '@/frontend/queries/profileQueries'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'
import { queryRefresh } from '@/frontend/services/query/queryRefresh'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouFoodSources {
  isOn: (source: SourceInfo) => boolean
  turn: (source: SourceInfo, on: boolean) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouFoodSources(): YouFoodSources {
  const chosen = useApp().user.settings.foodSources
  const client = useQueryClient()
  const { mutateAsync: change } = useProfileChange()
  const { mutate: bring } = useMutation({
    ...foodMutations.bringSources(),
    onError: (_error, id) => void put(id, false),
  })

  function put(id: string, on: boolean): Promise<boolean> {
    const newest = client.getQueryData(profileQueries.get().queryKey)?.item.settings.foodSources ?? chosen
    return change({ settings: { foodSources: { ...newest, [id]: on } } }).then(
      () => true,
      () => false,
    )
  }

  async function turn({ id, country }: SourceInfo, on: boolean): Promise<void> {
    if (!(await put(id, on))) return
    if (on && country) bring(id)
    else await queryRefresh(client, QUERY_OUTDATES.foods)
  }

  return { isOn: ({ id, on }) => chosen[id] ?? on, turn: (source, on) => void turn(source, on) }
}
