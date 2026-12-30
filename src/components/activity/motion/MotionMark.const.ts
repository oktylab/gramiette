import type { MessageKey } from '@/i18n'
import type { Motion } from '@/rules/activity/liveWay'

export type Shown = Motion | 'paused'

interface Look {
  icon: string
  name: MessageKey
  /** metres and time grow now */
  isCounted?: true
}

export const LOOKS: Record<Shown, Look> = {
  finding: { icon: 'crosshair', name: 'act.live.finding' },
  unsure: { icon: 'crosshair', name: 'act.live.unsure' },
  lost: { icon: 'gpsOff', name: 'act.live.lost' },
  still: { icon: 'stand', name: 'act.live.still' },
  paused: { icon: 'pause', name: 'act.live.paused' },
  foot: { icon: 'foot', name: 'act.kind.foot', isCounted: true },
  bike: { icon: 'bike', name: 'act.kind.bike', isCounted: true },
}
