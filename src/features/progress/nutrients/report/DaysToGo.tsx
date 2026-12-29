'use client'
import type { ReactElement } from 'react'
import { Bar, Card } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import { useApp } from '@/page/app/useApp'

// How far the diary is until nutrients can be judged at all.
export function DaysToGo({ judged }: Pick<NutrientItem, 'judged'>): ReactElement {
  const { t } = useApp()
  const title = t('progress.nutr.full')
  return (
    <Card title={title}>
      <div className="fig">
        {judged.days}
        <small>{t('progress.of', { goal: judged.needed })}</small>
      </div>
      <div className="mt-3">
        <Bar value={judged.days} max={judged.needed} label={title} />
      </div>
    </Card>
  )
}
