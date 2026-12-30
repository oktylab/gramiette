import { useQuery } from '@/page/address/useQuery'
import type { Where } from './entry'
import { useWhereOf } from './useWhereOf'

export function useWhere(): Where {
  const params = useQuery()
  return useWhereOf(params.get('date'), params.get('meal'))
}
