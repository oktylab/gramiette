import { useSearchParams } from 'next/navigation'
import type { Where } from '@/components/food'
import { useWhereOf } from './useWhereOf'

// In the address, so Back and a reload keep them.
export function useWhere(): Where {
  const params = useSearchParams()
  return useWhereOf(params.get('date'), params.get('meal'))
}
