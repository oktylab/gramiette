import type { ReactElement } from 'react'
import { UiSegRow } from '@/frontend/components/ui'
import { BODY_HOLD_PERCENTS } from '@/frontend/config/body'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useBodyHoldRange } from '@/frontend/hooks/body/useBodyHoldRange'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouRangeRowProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouRangeRow(_props: YouRangeRowProps): ReactElement {
  const { t } = useApp()
  const [range, setRange] = useBodyHoldRange()
  return (
    <UiSegRow
      id="range"
      title={t('you.goal.range')}
      options={uiChoices(
        BODY_HOLD_PERCENTS.map((value) => ({ value, label: `±${value} %` })),
        range,
        setRange,
      )}
    />
  )
}
