'use client'
import { type ReactElement, useState } from 'react'
import { DrinkSheet } from '@/components/food/drinks/DrinkSheet'
import { Icon, Later } from '@/components/ui'
import { addFood } from '@/page/app/addFood'
import { useApp } from '@/page/app/useApp'
import { goHome } from '@/page/gestures/pages/goBack'
import { WeighOn } from './WeighOn'

const OTHERS = [
  { is: 'drink', icon: 'cup' },
  { is: 'weight', icon: 'scale' },
] as const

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
