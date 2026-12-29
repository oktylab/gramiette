'use client'
import { type ReactElement, useState } from 'react'
import { useWay } from '@/components/activity'
import { SheetFoot } from '@/components/ui'
import { ACTIVITY_LIMITS } from '@/config/activity'
import { activities, type ActivityChange, type ActivityLine } from '@/contracts/activities'
import type { ActivityDetail } from '@/domain/activity'
import { hundredths } from '@/domain/numbers'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { CorrectRow } from './CorrectRow'
import { CorrectSets } from './CorrectSets'

export interface CorrectFormProps {
  item: ActivityLine
  onClose: () => void
}

// The time, the sets, and the distance where a machine or the person knows it better.
export function CorrectForm({ item, onClose }: CorrectFormProps): ReactElement {
  const { t } = useApp()
  const way = useWay()
  const { saving, save } = useSave()
  const [minutes, setMinutes] = useState<number | null>(Math.round(item.seconds / 6) / 10)
  const [detail, setDetail] = useState<ActivityDetail>(item.detail)
  const [far, setFar] = useState<number | null>(item.distanceM === null ? null : hundredths(item.distanceM / way.unitM))
  const asksDistance = detail.way === 'mill' || detail.way === 'route'

  const store = (): Promise<void> =>
    save(async () => {
      const seconds = Math.min(ACTIVITY_LIMITS.seconds, Math.round((minutes ?? 0) * 60))
      const body: ActivityChange = {
        ...(seconds !== item.seconds && { seconds }),
        ...(detail !== item.detail && { detail }),
        ...(asksDistance && { distanceM: far ? far * way.unitM : null }),
      }
      await ask(activities.change, { params: { id: item.id }, body })
      invalidate(activities)
      onClose()
    })
  return (
    <div className="grid gap-4">
      <div className="sect-b">
        <CorrectRow label={t('act.graph.time')} value={minutes} onChange={setMinutes} unit="min" />
        {asksDistance && <CorrectRow label={t('act.graph.distance')} value={far} onChange={setFar} unit={way.unit} />}
        <CorrectSets detail={detail} onChange={setDetail} />
      </div>
      <SheetFoot label={t('common.save')} isOff={saving || !minutes} onGo={store} />
    </div>
  )
}
