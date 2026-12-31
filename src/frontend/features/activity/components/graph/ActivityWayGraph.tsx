import type { ReactElement } from 'react'
import { ActivityGraph } from './ActivityGraph'
import { UiChoice } from '@/frontend/components/ui'
import { type ActivityGraphed, useActivityGraph } from '@/frontend/features/activity/hooks/saved/useActivityGraph'
import { useApp } from '@/frontend/hooks/app/useApp'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityWayGraphProps extends ActivityGraphed {
  at: number | null
  onAt: (at: number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityWayGraph({ at, onAt, ...gone }: ActivityWayGraphProps): ReactElement {
  const { t } = useApp()
  const { line, shows, offered } = useActivityGraph(gone)
  return (
    <section className="mt-22">
      <UiChoice
        label={t('activity.line')}
        options={uiChoices(
          offered.map((value) => ({ value, label: t(`activity.line.${value}`) })),
          shows,
          (next) => storageValues.map.change({ line: next }),
        )}
      />
      <ActivityGraph line={line} at={at} onAt={onAt} label={t(`activity.line.${shows}`)} />
    </section>
  )
}
