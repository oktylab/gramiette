import { useMemo } from 'react'
import { servings } from '@/contracts/servings'
import { useAnswer } from '@/page/api/useAnswer'
import { OwnPortions } from './OwnPortions'

export function useOwnPortions(): OwnPortions {
  const mine = useAnswer(servings.list, {}).data?.items
  return useMemo(() => new OwnPortions(mine), [mine])
}
