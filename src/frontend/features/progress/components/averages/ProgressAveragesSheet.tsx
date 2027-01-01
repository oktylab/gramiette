import { type ReactElement, useState } from 'react'
import { UiChoice, UiSheet, UiWaitCard, UiWaiting } from '@/frontend/components/ui'
import type { History } from '@/shared/schemas/diary/history'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { ProgressAveragesBy } from '@/frontend/features/progress/utils/charts/progressAverage'
import { ProgressAveragesOver } from './ProgressAveragesOver'
import { ProgressFoodFacts } from './ProgressFoodFacts'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressAveragesSheetProps {
  history: History
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressAveragesSheet({ history, onClose }: ProgressAveragesSheetProps): ReactElement {
  const { t } = useApp()
  const [by, setBy] = useState<ProgressAveragesBy>('weeks')
  return (
    <UiSheet isOpen onClose={onClose} title={t('progress.link.averages')} size="full">
      <UiChoice
        label={t('progress.link.averages')}
        options={uiChoices(
          [
            { value: 'weeks', label: t('progress.weeks') },
            { value: 'months', label: t('progress.months') },
          ],
          by,
          setBy,
        )}
      />
      <UiWaiting fallback={<UiWaitCard />}>
        <ProgressFoodFacts history={history} />
        <ProgressAveragesOver by={by} />
      </UiWaiting>
    </UiSheet>
  )
}
