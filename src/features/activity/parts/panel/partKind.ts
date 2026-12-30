import type { ActivityKind } from '@/domain/activity'
import type { Part } from '@/rules/activity/partsOf'

type PartKind = ActivityKind | 'stop' | 'unsure' | 'lost' | 'straight' | 'pause' | 'cut' | 'jump'

// What a part is called: nobody took a straight line where the signal was lost, and nobody paused where it jumped.
export function partKind({ is, isSaid, isJump }: Pick<Part, 'is' | 'isSaid' | 'isJump'>, kind: ActivityKind): PartKind {
  if (is === 'gone') return kind
  if (is === 'straight') return isSaid ? 'straight' : 'lost'
  if (is !== 'break') return is
  if (isJump) return 'jump'
  return isSaid ? 'cut' : 'pause'
}
