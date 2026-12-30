import { useMemo } from 'react'
import { servings } from '@/contracts/servings'
import { useLater } from '@/page/api/useLater'
import { OwnPortions } from './OwnPortions'

export function useOwnPortions(): OwnPortions {
  const mine = useLater(servings.list, {})?.items
  return useMemo(() => new OwnPortions(mine), [mine])
}
