import type { ActivityKind } from '@/domain/activity'
import type { MessageKey } from '@/i18n'
import type { TileName } from './tilesOf'

// What a tile is called: what is gone, by what somebody did.
export const tileName = (name: TileName, kind: ActivityKind): MessageKey =>
  name === 'go' ? `act.kind.${kind}` : `act.edit.${name}`
