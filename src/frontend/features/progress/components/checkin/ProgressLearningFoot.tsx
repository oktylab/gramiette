import { type ReactElement, useState } from 'react'
import { BodyWeighSheet } from '@/frontend/components/body/BodyWeighSheet'
import { UiSheetFoot } from '@/frontend/components/ui'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import { foodAdding } from '@/frontend/services/foods/FoodAdding'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressLearningFootProps {
  energy: ReadyEnergy
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressLearningFoot({ energy, onClose }: ProgressLearningFootProps): ReactElement {
  const { t } = useApp()
  const [isWeighing, setIsWeighing] = useState(false)
  function logFood(): void {
    onClose()
    foodAdding.open({ date: energy.today })
  }
  if (energy.needs.weighIns <= 0) return <UiSheetFoot label={t('progress.logFood')} onGo={logFood} />
  return (
    <>
      <UiSheetFoot label={t('progress.weigh')} onGo={() => setIsWeighing(true)} />
      {isWeighing && <BodyWeighSheet lastKg={energy.body.scaleKg} onClose={() => setIsWeighing(false)} />}
    </>
  )
}
