'use client'
import type { ReactElement } from 'react'
import { useLeft } from '@/components/food/amount/useLeft'
import { useApp } from '@/page/app/useApp'

export function LeftLine({ date }: { date: string }): ReactElement | null {
  const { t, fmt } = useApp()
  const energy = useLeft(date)('energy')
  if (energy === null) return null
  return (
    <span className="fadd-left num">
      {t(energy < 0 ? 'food.over' : 'food.left', { v: fmt.energy(Math.abs(energy)) })}
    </span>
  )
}
