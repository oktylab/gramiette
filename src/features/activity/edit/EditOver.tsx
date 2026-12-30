import type { ReactElement } from 'react'
import { useWay } from '@/components/activity/useWay'
import type { Activity } from '@/contracts/activities'
import { useApp } from '@/page/app/useApp'
import { clockText } from '@/page/format/clockText'

interface EditOverProps {
  item: Activity
  onDone: () => void
}

export function EditOver({ item: { distanceM, seconds }, onDone }: EditOverProps): ReactElement {
  const { t } = useApp()
  const { value, unit } = useWay().far(distanceM)
  return (
    <div className="edit-over">
      <p className="num" role="status">
        <b>{`${value} ${unit}`}</b>
        <b>{clockText(seconds)}</b>
      </p>
      <button type="button" className="btn sm" onClick={onDone}>
        {t('common.done')}
      </button>
    </div>
  )
}
