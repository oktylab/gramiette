import type { ReactElement } from 'react'
import { ActivityFace } from '@/components/activity/ActivityFace'
import { durationText } from '@/components/activity/activityText'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { localISO, relDay } from '@/page/format/days'
import type { FoundItem } from './foundItem'

interface FoundRowProps {
  item: FoundItem
  isPicked: boolean
  onPick: () => void
}

export function FoundRow({ item: { is, looks }, isPicked, onPick }: FoundRowProps): ReactElement {
  const { t, fmt } = useApp()
  const more = is === 'new' ? durationText(looks.seconds, t) : t(`you.import.${is}`)
  const about = `${relDay(localISO(new Date(looks.startedAt)), t, fmt.date)}, ${more}`
  return (
    <button type="button" className="act-row" aria-pressed={isPicked} disabled={is !== 'new'} onClick={onPick}>
      <ActivityFace item={looks} about={about} />
      {is === 'new' && <span className="tick">{isPicked && <Icon name="check" />}</span>}
    </button>
  )
}
