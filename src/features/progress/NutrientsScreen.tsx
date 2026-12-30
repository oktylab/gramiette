'use client'
import { type ReactElement, useState } from 'react'
import { Header, Info, Waits } from '@/components/ui'
import { isDay } from '@/domain/days'
import type { DriCode } from '@/domain/nutrients'
import { NutrientReportView } from '@/features/progress/nutrients/NutrientReportView'
import { RangePicker } from '@/features/progress/range/RangePicker'
import { useQuery } from '@/page/address/useQuery'
import { useApp } from '@/page/app/useApp'

export function NutrientsScreen(): ReactElement {
  const { t } = useApp()
  const asked = useQuery().get('date')
  const date = asked && isDay(asked) ? asked : null
  const [isShown, show] = useState(true)
  const [picked, setPicked] = useState<DriCode | null>(null)
  const name = t('progress.link.nutrients')
  const title = (
    <span className="inline-flex items-center gap-2">
      {name}
      <Info title={name} wiki="how-to-read-your-micronutrients" more={t('wiki.readMore')}>
        {t('progress.nutr.info')}
      </Info>
    </span>
  )
  return (
    <>
      <Header
        title={title}
        back={{ label: t('tab.progress'), to: '/progress' }}
        right={<RangePicker day={date ? { date, isShown, show } : null} />}
      />
      <Waits name="nutrients">
        <NutrientReportView date={isShown ? date : null} picked={picked} onPick={setPicked} />
      </Waits>
    </>
  )
}
