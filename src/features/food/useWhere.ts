import type { Where } from '@/components/food'
import { useWhereOf } from './useWhereOf'
import { useQuery } from '@/page/address/useQuery'

// In the address, so Back and a reload keep them.
export function useWhere(): Where {
  const params = useQuery()
  return useWhereOf(params.get('date'), params.get('meal'))
}
