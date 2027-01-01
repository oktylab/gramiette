import { type ReactElement, useState } from 'react'
import { NutrientDayPlate } from '@/frontend/components/nutrients/NutrientDayPlate'
import { UiCard, UiIconButton } from '@/frontend/components/ui'
import { useProgressReadyEnergy } from '@/frontend/features/progress/hooks/useProgressReadyEnergy'
import { useProgressHistory } from '@/frontend/features/progress/hooks/useProgressHistory'
import { progressWholeDays } from '@/frontend/features/progress/utils/range/progressWholeDays'
import { useProgressRange } from '@/frontend/features/progress/hooks/useProgressRange'
import { useApp } from '@/frontend/hooks/app/useApp'
import { averageDay } from '@/frontend/features/progress/utils/charts/progressAverage'
import { ProgressAveragesSheet } from './ProgressAveragesSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressAveragesCardProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressAveragesCard(_props: ProgressAveragesCardProps): ReactElement | null {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const { finished, hasFood } = useProgressRange()
  const history = useProgressHistory(finished)
  const energy = useProgressReadyEnergy()

  const title = t('progress.link.averages')
  const whole = progressWholeDays(
    history.days.filter((day) => day.logged),
    energy,
  )
  if (!hasFood || !whole.length) return null
  const more = (
    <UiIconButton
      as={<button type="button" className="-my-12 -me-10" />}
      icon="chart"
      label={t('progress.overTime')}
      onClick={() => setIsOpen(true)}
    />
  )
  return (
    <UiCard title={title} action={more}>
      <NutrientDayPlate {...averageDay(whole)} isOver />
      {isOpen && <ProgressAveragesSheet history={history} onClose={() => setIsOpen(false)} />}
    </UiCard>
  )
}
