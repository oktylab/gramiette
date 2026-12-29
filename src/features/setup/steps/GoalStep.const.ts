import type { GoalKind } from '@/domain/goals'

export const ALL: GoalKind[] = ['lose', 'maintain', 'gain', 'recomp']
export const WITHOUT_LOSING: GoalKind[] = ['maintain', 'gain']
