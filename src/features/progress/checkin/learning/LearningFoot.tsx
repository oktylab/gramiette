'use client'
import { type ReactElement, useState } from 'react'
import { WeighSheet } from '@/components/body/WeighSheet'
import { SheetFoot } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { addFood } from '@/page/app/add/addFood'
import { useApp } from '@/page/app/useApp'

interface LearningFootProps {
  energy: ReadyEnergy
  onClose: () => void
}

// What the model still needs most: a weigh-in, else a day of food.
export function LearningFoot({ energy, onClose }: LearningFootProps): ReactElement {
  const { t } = useApp()
  const [isWeighing, setWeighing] = useState(false)
  function logFood(): void {
    onClose()
    addFood.open({ date: energy.today })
  }
  if (energy.needs.weighIns <= 0) return <SheetFoot label={t('progress.logFood')} onGo={logFood} />
  return (
    <>
      <SheetFoot label={t('progress.weigh')} onGo={() => setWeighing(true)} />
      {isWeighing && <WeighSheet lastKg={energy.body.scaleKg} onClose={() => setWeighing(false)} />}
    </>
  )
}
