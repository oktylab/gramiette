import { useQuery } from '@tanstack/react-query'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { useAppStoredText } from '@/frontend/hooks/app/useAppStoredText'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayHasTarget(today: string): boolean {
  const [remembered] = useAppStoredText(STORAGE_KEYS.hasTarget)
  const { data: plan } = useQuery(energyQueries.targets(today))
  return plan ? !!plan.current : remembered !== 'no'
}
