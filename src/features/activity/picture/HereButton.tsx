import { type ReactElement, useSyncExternalStore } from 'react'
import { Icon } from '@/components/ui'
import type { Hand, MapView } from '@/map/mapView'
import { useApp } from '@/page/app/useApp'
import { isFinding } from '@/page/recording/placeState'
import { whereabouts } from '@/page/recording/Whereabouts'

const BACK = { icon: 'gps', says: 'act.map.here' } as const

const LIVE = {
  off: { icon: 'gps', says: 'act.map.ahead' },
  ahead: { icon: 'navigation', says: 'act.map.north' },
  turned: BACK,
  away: BACK,
  sent: BACK,
} as const satisfies Record<Hand, object>

const WHOLE = { icon: 'gps', says: 'act.map.whole' } as const

interface HereButtonProps {
  view: Pick<MapView, 'isLive' | 'again' | 'isEdited'>
  hand: Hand
  onTap: () => void
}

export function HereButton({ view: { isLive, again, isEdited }, hand, onTap }: HereButtonProps): ReactElement | null {
  const { t } = useApp()
  const isSearching = useSyncExternalStore(whereabouts.subscribe, isFinding, () => false)
  const isNow = isLive && !again
  if (isEdited && hand === 'off') return null

  const isThere = hand === 'off' || hand === 'ahead'
  const { icon, says } = isLive ? LIVE[hand] : WHOLE
  return (
    <button
      type="button"
      className={isNow && isSearching ? 'iconbtn act-finding' : 'iconbtn'}
      aria-label={t(says)}
      onClick={() => {
        onTap()
        if (isNow) void whereabouts.wake()
      }}
    >
      <Icon name={icon} fill={isThere} />
    </button>
  )
}
