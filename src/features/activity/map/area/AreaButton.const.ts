import type { AreaState } from '@/page/map/offline/areaState'

export const PIN_CLASS: Record<AreaState, string> = {
  missing: 'act-area',
  going: 'act-area is-loading',
  waiting: 'act-area is-loading',
  stopped: 'act-area is-begun',
  here: 'act-area',
}
