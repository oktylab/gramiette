import { useStoredValue } from '@/page/storage/useStoredValue'
import { type HealthRead, scale } from './healthRead'

export const useHealthRead = (): HealthRead => useStoredValue(scale.kept)
