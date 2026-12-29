import type { ReactElement } from 'react'
import { SegRow } from '@/features/you/setting/SegRow'
import { useApp } from '@/page/app/useApp'
import { useStoredChoice } from '@/page/storage/useStoredChoice'
import { PERCENTS } from './HoldRange.const'

// How far from the weight that is held still counts as holding it, in the chart on Progress.
export function HoldRange(): ReactElement {
  const { t } = useApp()
  const [range, setRange] = useStoredChoice('app-weight-range', PERCENTS, '1')
  return (
    <SegRow
      id="range"
      title={t('you.goal.range')}
      value={range}
      options={PERCENTS.map((value) => ({ value, label: `±${value} %` }))}
      onChange={setRange}
    />
  )
}
