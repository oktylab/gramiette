'use client'
import { type ReactElement, useState } from 'react'
import { Card, IconButton } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import { AverageFigure } from './AverageFigure'
import { DailyChart } from './DailyChart'
import { knownOf } from './knownOf'
import { OwnTargetSheet } from '@/features/progress/nutrients/target/OwnTargetSheet'

interface AverageCardProps {
  code: DriCode
  item: NutrientItem
  name: string | undefined
}

export function AverageCard({ code, item, name }: AverageCardProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const isKnown = knownOf(item) !== 'unknown'
  // without an amount, what a day needs is the number to show
  const needed = item.limit ? 'progress.limit' : 'progress.target'
  const heading = t(isKnown ? 'progress.average' : needed)
  const own = <IconButton icon="target" label={t('progress.own')} onClick={() => setOpen(true)} />
  return (
    <Card title={name ?? heading} action={own}>
      {name && <p className="small muted mb-1">{heading}</p>}
      <AverageFigure item={item} />
      {isKnown && <DailyChart code={code} reference={item.reference} isLimit={item.limit} />}
      {isOpen && <OwnTargetSheet item={item} onClose={() => setOpen(false)} />}
    </Card>
  )
}
