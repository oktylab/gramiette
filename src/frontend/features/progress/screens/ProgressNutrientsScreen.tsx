'use client'
import { type ReactElement, useState } from 'react'
import { UiHeader, UiInfoButton, UiWaiting } from '@/frontend/components/ui'
import { isDay } from '@/shared/utils/days'
import type { DriCode } from '@/shared/enums/nutrients'
import { ProgressNutrientReportView } from '@/frontend/features/progress/components/nutrients/ProgressNutrientReportView'
import { ProgressRangePicker } from '@/frontend/features/progress/components/range/ProgressRangePicker'
import { useAppQuery } from '@/frontend/hooks/app/useAppQuery'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientsScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientsScreen(_props: ProgressNutrientsScreenProps): ReactElement {
  const { t } = useApp()
  const asked = useAppQuery().get('date')
  const date = asked && isDay(asked) ? asked : null
  const [isShown, setIsShown] = useState(true)
  const [picked, setPicked] = useState<DriCode | null>(null)
  const name = t('progress.link.nutrients')
  const title = (
    <span className="inline-flex items-center gap-8">
      {name}
      <UiInfoButton title={name} wiki="how-to-read-your-micronutrients" more={t('common.readMore')}>
        {t('progress.nutr.info')}
      </UiInfoButton>
    </span>
  )
  return (
    <>
      <UiHeader
        title={title}
        back={{ label: t('tab.progress'), to: '/progress' }}
        right={<ProgressRangePicker day={date ? { date, isShown, onShow: setIsShown } : null} />}
      />
      <UiWaiting>
        <ProgressNutrientReportView date={isShown ? date : null} picked={picked} onPick={setPicked} />
      </UiWaiting>
    </>
  )
}
