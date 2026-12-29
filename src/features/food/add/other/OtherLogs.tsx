'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { useWeights } from '@/components/body/useWeights'
import { weightBefore } from '@/components/body/weightBefore'
import { WeighSheet } from '@/components/body/WeighSheet'
import { Icon } from '@/components/ui'
import { AddActivitySheet } from '@/features/activity'
import { DrinkSheet } from '@/features/food/drinks/DrinkSheet'
import { addFood } from '@/page/app/add/addFood'
import { useApp } from '@/page/app/useApp'
import { goHome } from '@/page/gestures/pages/goHome'
import { OTHERS } from './OtherLogs.const'

// What is logged and is no food, one tap further. It ends as food does: on Today, on its day.
export function OtherLogs({ date }: { date: string }): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const weights = useWeights().data?.items ?? []
  const [open, setOpen] = useState<(typeof OTHERS)[number]['is'] | null>(null)
  const close = (): void => setOpen(null)
  function show(day: string): void {
    addFood.close()
    goHome(router, day)
  }
  return (
    <div className="fadd-other">
      <div>
        {OTHERS.map(({ is, icon }) => (
          <button key={is} type="button" onClick={() => setOpen(is)}>
            <Icon name={icon} />
            {t(`food.other.${is}`)}
          </button>
        ))}
      </div>
      <DrinkSheet open={open === 'drink'} onClose={close} date={date} />
      {open === 'weight' && (
        <WeighSheet lastKg={weightBefore(weights, date)} day={date} onClose={close} onSaved={show} />
      )}
      {open === 'activity' && <AddActivitySheet date={date} onClose={close} onAdded={show} />}
    </div>
  )
}
