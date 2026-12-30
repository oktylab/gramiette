import { type ReactElement, useSyncExternalStore } from 'react'
import { Icon } from '@/components/ui'
import type { Hand, MapView } from '@/features/activity/map/mapView'
import { useApp } from '@/page/app/useApp'
import { whereabouts } from '@/page/recording/Whereabouts'
import { LIVE, WHOLE } from './HereButton.const'
import { isFinding } from './isFinding'

interface HereButtonProps {
  view: Pick<MapView, 'isLive' | 'again' | 'isEdited'>
  hand: Hand
  onTap: () => void
}

// Back to the dot, then the map turns with the phone, then north is up again. On a way that is over: back to all of it.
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
