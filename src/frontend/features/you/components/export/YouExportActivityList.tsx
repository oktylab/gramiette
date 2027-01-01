import { useSuspenseQueries } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiSheetFoot } from '@/frontend/components/ui'
import { YouPickList } from '@/frontend/features/you/components/data/YouPickList'
import type { YouExportChoice, YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityQueries } from '@/frontend/queries/activityQueries'
import type { DayRange } from '@/shared/schemas/profile/fields'
import { durationText } from '@/frontend/utils/activity/activityText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouExportActivityListProps {
  spans: DayRange[]
  picked: ReadonlySet<string> | null
  onPick: (choice: YouExportChoice) => void
  onMake: (wanted: YouExportWanted) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouExportActivityList({ spans, picked, onPick, onMake }: YouExportActivityListProps): ReactElement {
  const { t, fmt } = useApp()
  const found = useSuspenseQueries({ queries: spans.map((span) => activityQueries.list(span)) })
  const items = found
    .flatMap(({ data }) => data.items)
    .toSorted((one, other) => other.startedAt.localeCompare(one.startedAt))
  const chosen = picked ?? new Set(items.map(({ id }) => id))
  return (
    <>
      <YouPickList
        items={items.map((looks) => ({ id: looks.id, looks, more: durationText(looks.seconds, t) }))}
        picked={chosen}
        onPick={(ids) => onPick({ is: 'activities', picked: new Set(ids) })}
      />
      <UiSheetFoot
        label={chosen.size ? t('you.export.go', { n: fmt.num(chosen.size) }) : t('you.export.button')}
        isOff={!chosen.size}
        onGo={() => onMake({ is: 'activities', picked: items.filter(({ id }) => chosen.has(id)) })}
      />
    </>
  )
}
