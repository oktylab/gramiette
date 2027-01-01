import { usePrefetchQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiPanel, UiRow } from '@/frontend/components/ui'
import type { YouExportChoice, YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityQueries } from '@/frontend/queries/activityQueries'
import { CSV_KINDS } from '@/shared/enums/dataFiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouExportKindsProps {
  onPick: (choice: YouExportChoice) => void
  onMake: (wanted: YouExportWanted) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouExportKinds({ onPick, onMake }: YouExportKindsProps): ReactElement {
  const { t } = useApp()
  usePrefetchQuery(activityQueries.times())
  return (
    <UiPanel>
      <UiRow title={t('you.export.everything')} value="JSON" onClick={() => onMake({ is: 'everything' })} />
      <UiRow
        title={t('you.export.activities')}
        value="GPX"
        hasChevron
        onClick={() => onPick({ is: 'activities', picked: null })}
      />
      {CSV_KINDS.map((kind) => (
        <UiRow
          key={kind}
          title={t(`you.export.${kind}`)}
          value="CSV"
          hasChevron
          onClick={() => onPick({ is: 'table', kind, days: null })}
        />
      ))}
    </UiPanel>
  )
}
