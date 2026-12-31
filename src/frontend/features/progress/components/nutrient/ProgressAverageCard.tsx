import { type ReactElement, useState } from 'react'
import { UiCard, UiIconButton } from '@/frontend/components/ui'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import type { DriCode } from '@/shared/enums/nutrients'
import { progressKnown } from '@/frontend/features/progress/utils/nutrients/progressKnown'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressAverageFigure } from './ProgressAverageFigure'
import { ProgressDailyChart } from './ProgressDailyChart'
import { ProgressOwnTargetSheet } from './ProgressOwnTargetSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressAverageCardProps {
  code: DriCode
  item: NutrientItem
  name: string | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressAverageCard({ code, item, name }: ProgressAverageCardProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const isKnown = progressKnown(item) !== 'unknown'
  const needed = item.limit ? 'progress.limit' : 'progress.target'
  const heading = t(isKnown ? 'progress.average' : needed)
  const own = (
    <UiIconButton
      as={<button type="button" className="-my-12 -me-10" />}
      icon="target"
      label={t('progress.own')}
      onClick={() => setIsOpen(true)}
    />
  )
  return (
    <UiCard title={name ?? heading} action={own}>
      {name && <p className="mb-4 text-14/1.42 text-label-2">{heading}</p>}
      <ProgressAverageFigure item={item} />
      {isKnown && <ProgressDailyChart code={code} reference={item.reference} isLimit={item.limit} />}
      {isOpen && <ProgressOwnTargetSheet item={item} onClose={() => setIsOpen(false)} />}
    </UiCard>
  )
}
