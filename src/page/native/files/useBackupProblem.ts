import type { AutoBackup } from './autoBackup'
import { useAutoBackup } from './useAutoBackup'

export function useBackupProblem(): NonNullable<AutoBackup['error']>['code'] | null {
  const { every, error } = useAutoBackup()
  return every === 'off' ? null : (error?.code ?? null)
}
