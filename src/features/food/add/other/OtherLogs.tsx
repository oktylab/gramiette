'use client'
import { type ReactElement, useState } from 'react'
import { Icon, Later } from '@/components/ui'
import { DrinkSheet } from '@/features/food/drinks/DrinkSheet'
import { addFood } from '@/page/app/add/addFood'
import { useApp } from '@/page/app/useApp'
import { goHome } from '@/page/gestures/pages/goHome'
import { OTHERS } from './OtherLogs.const'
import { WeighOn } from './WeighOn'

// What is logged and is no food, one tap further. It ends as food does: on Today, on its day.
export function OtherLogs({ date }: { date: string }): ReactElement {
  const { t } = useApp()
  const [open, setOpen] = useState<(typeof OTHERS)[number]['is'] | null>(null)
  const close = (): void => setOpen(null)
  function show(day: string): void {
    addFood.close()
    goHome(day)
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
        <Later>
          <WeighOn day={date} onClose={close} onSaved={show} />
        </Later>
      )}
    </div>
  )
}
