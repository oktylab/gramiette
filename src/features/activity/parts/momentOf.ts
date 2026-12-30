import { SECOND_MS } from '@/domain/days'
import type { SavedWay } from './useParts'

// When somebody was at a place of the phone, on the clock on the wall.
export const momentOf = ({ recordedAt, moments }: Pick<SavedWay, 'recordedAt' | 'moments'>, id: number): Date =>
  new Date(recordedAt + (moments[id] ?? 0) * SECOND_MS)
