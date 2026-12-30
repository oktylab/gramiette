'use client'
import { type ReactElement, useState } from 'react'
import { Card, IconButton } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import { knownOf } from '@/features/progress/nutrients/knownOf'
import { useApp } from '@/page/app/useApp'
import { AverageFigure } from './AverageFigure'
import { DailyChart } from './DailyChart'
import { OwnTargetSheet } from './OwnTargetSheet'

interface AverageCardProps {
  code: DriCode
  item: NutrientItem
  name: string | undefined
}

export function AverageCard({ code, item, name }: AverageCardProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const isKnown = knownOf(item) !== 'unknown'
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
