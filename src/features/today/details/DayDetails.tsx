'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import type { DiaryDay } from '@/contracts/diary'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import { DetailRow } from './DetailRow'
import { detailRows } from './detailRows'
import { ProteinPerMeal } from './ProteinPerMeal'
import { targetOf } from '@/features/today/overview/targetOf'

interface DayDetailsProps {
  isOpen: boolean
  onClose: () => void
  day: DiaryDay
  targets: MacroTargets | null
}

export function DayDetails({ isOpen, onClose, day, targets }: DayDetailsProps): ReactElement {
  const { t, user } = useApp()
  const eaten = day.totals
  const { overview, showMicronutrients } = user.settings
  return (
    <Sheet open={isOpen} onClose={onClose} title={t('today.details')}>
      <div className="dd">
        {detailRows({ totals: eaten.totals, targets, overview, showMicronutrients }).map((code) => (
          <DetailRow key={code} code={code} eaten={eaten} goal={targetOf(targets, code)} />
        ))}
      </div>
      <ProteinPerMeal meals={day.meals} />
      <Link href={`/nutrients?date=${day.date}`} className="btn mt-6" onClick={onClose}>
        {t('today.details.more')}
      </Link>
    </Sheet>
  )
}
