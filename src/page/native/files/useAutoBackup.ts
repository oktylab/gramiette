import { useStoredValue } from '@/page/storage/useStoredValue'
import { type AutoBackup, kept } from './autoBackup'

export const useAutoBackup = (): AutoBackup => useStoredValue(kept)
