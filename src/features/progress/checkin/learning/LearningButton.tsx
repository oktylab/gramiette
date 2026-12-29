'use client'
import { type ReactElement, useState } from 'react'
import { WeighSheet } from '@/components/body/WeighSheet'
import type { ReadyEnergy } from '@/contracts/energy'
import { addFood } from '@/page/app/add/addFood'
import { useApp } from '@/page/app/useApp'

interface LearningButtonProps {
  energy: ReadyEnergy
}

// What the model still needs most: a weigh-in, else a day of food.
export function LearningButton({ energy }: LearningButtonProps): ReactElement {
  const { t } = useApp()
  const [isWeighing, setWeighing] = useState(false)
  return (
    <div className="mt-6">
      {energy.needs.weighIns > 0 ? (
        <button type="button" className="btn primary" onClick={() => setWeighing(true)}>
          {t('progress.weigh')}
        </button>
      ) : (
        <button type="button" className="btn primary" onClick={() => addFood.open({ date: energy.today })}>
          {t('progress.logFood')}
        </button>
      )}
      {isWeighing && <WeighSheet lastKg={energy.body.scaleKg} onClose={() => setWeighing(false)} />}
    </div>
  )
}
