'use client'
import { type ReactElement, useState } from 'react'
import { Card, Menu } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import { AverageFigure } from './AverageFigure'
import { DailyChart } from './DailyChart'
import { OwnTargetSheet } from './OwnTargetSheet'

interface AverageCardProps {
  code: DriCode
  /** undefined until the answer is there */
  item: NutrientItem | undefined
  name: string | undefined
}

export function AverageCard({ code, item, name }: AverageCardProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const menu = item && (
    <Menu
      label={t('progress.average')}
      items={[{ icon: 'target', label: t('progress.own'), onClick: () => setOpen(true) }]}
    />
  )
  return (
    <Card title={name ?? t('progress.average')} action={menu}>
      {item && name && <p className="small muted mb-1">{t('progress.average')}</p>}
      {item && <AverageFigure item={item} />}
      <DailyChart code={code} reference={item?.reference} isLimit={item?.limit} />
      {isOpen && item && <OwnTargetSheet item={item} onClose={() => setOpen(false)} />}
    </Card>
  )
}
