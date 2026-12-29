import { ACTIVITY_LIMITS } from '@/config/activity'

export const USUAL = ['20', '25', '50'] as const
export const { least, most } = ACTIVITY_LIMITS.poolM
