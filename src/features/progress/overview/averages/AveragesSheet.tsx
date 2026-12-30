'use client'
import { type ReactElement, useState } from 'react'
import { Segmented, Sheet, Waits } from '@/components/ui'
import type { History } from '@/contracts/history'
import { useApp } from '@/page/app/useApp'
import type { AveragesBy } from './averages'
import { AveragesOver } from './AveragesOver'
import { FoodFacts } from './FoodFacts'

interface AveragesSheetProps {
  /** of the days that the page shows */
  history: History
  onClose: () => void
}

export function AveragesSheet({ history, onClose }: AveragesSheetProps): ReactElement {
  const { t } = useApp()
  const [by, setBy] = useState<AveragesBy>('weeks')
  return (
    <Sheet open onClose={onClose} title={t('progress.link.averages')} full>
      <Segmented
        value={by}
        onChange={setBy}
        label={t('progress.link.averages')}
        options={[
          { value: 'weeks', label: t('progress.weeks') },
          { value: 'months', label: t('progress.months') },
        ]}
      />
      <Waits name="averages">
        <FoodFacts history={history} />
        <AveragesOver by={by} />
      </Waits>
    </Sheet>
  )
}
