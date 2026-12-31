import { storageValues } from '@/frontend/services/storage/StorageValues'
import type { PhoneBackup } from '@/frontend/schemas/phone/phoneBackup'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useTodayBackupProblem(): NonNullable<PhoneBackup['error']>['code'] | null {
  const { every, error } = useAppStoredValue(storageValues.autoBackup)
  return every === 'off' ? null : (error?.code ?? null)
}
