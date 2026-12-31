import type { ReactElement } from 'react'
import { UiBar, UiCard, UiFigure } from '@/frontend/components/ui'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressDaysCardProps {
  judged: NutrientItem['judged']
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressDaysCard({ judged }: ProgressDaysCardProps): ReactElement {
  const { t } = useApp()
  const title = t('progress.nutr.full')
  return (
    <UiCard title={title}>
      <UiFigure unit={t('progress.of', { goal: judged.needed })}>{judged.days}</UiFigure>
      <div className="mt-12">
        <UiBar value={judged.days} max={judged.needed} label={title} />
      </div>
    </UiCard>
  )
}
