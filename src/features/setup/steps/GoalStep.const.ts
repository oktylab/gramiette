import type { GoalKind } from '@/domain/goals'

export const ALL: GoalKind[] = ['lose', 'maintain', 'gain', 'recomp']
export const WITHOUT_LOSING: GoalKind[] = ['maintain', 'gain']

export const PICTURES: Record<GoalKind, string> = { lose: 'lose', maintain: 'hold', gain: 'gain', recomp: 'muscle' }
