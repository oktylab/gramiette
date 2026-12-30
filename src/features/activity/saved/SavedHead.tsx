import type { ReactElement } from 'react'
import { titleOf } from '@/components/activity'
import { Icon } from '@/components/ui'
import type { Activity } from '@/contracts/activities'
import { CardHead } from '@/features/activity/card/CardHead'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'

interface SavedHeadProps {
  item: Activity
  onReplay: () => void
}

// What it was and when, and beside it the way to see it go again.
export function SavedHead({ item, onReplay }: SavedHeadProps): ReactElement {
  const { t, fmt } = useApp()
  const { date, startedAt } = item
  return (
    <CardHead
      title={<h1>{titleOf(item, t)}</h1>}
      about={`${relDay(date, t, fmt.date)}, ${fmt.time(startedAt)}`}
      aside={
        <button type="button" className="iconbtn" aria-label={t('act.replay')} onClick={onReplay}>
          <Icon name="play" fill />
        </button>
      }
    />
  )
}
