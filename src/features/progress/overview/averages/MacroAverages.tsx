'use client'
import type { ReactElement } from 'react'
import { mean } from '@/components/charts'
import { LeastText } from '@/components/food'
import { Bar } from '@/components/ui'
import { MACROS } from '@/features/progress/macros'
import type { HistoryDay } from '@/features/progress/useHistory'
import { useApp } from '@/page/app/useApp'
import { eatenOf } from '@/rules/analytics/eatenOf'

interface MacroAveragesProps {
  days: HistoryDay[]
}

export function MacroAverages({ days }: MacroAveragesProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <div className="trio">
      {MACROS.map(({ code, color }) => {
        const average = mean(days.map((day) => eatenOf(day, code)))
        const goal = mean(days.map((day) => day.targets?.[code]))
        if (average === null) return null
        const name = t(`nutrient.${code}`)
        // One food that does not say makes the average a lower bound.
        const isLeast = days.some((day) => day.partial.includes(code))
        return (
          <div key={code}>
            <span className="small muted">{name}</span>
            <b className="num">
              <LeastText text={fmt.num(average, 0)} isLeast={isLeast} />
              <small> g</small>
            </b>
            {goal !== null && <Bar value={average} max={goal} color={color} label={name} />}
          </div>
        )
      })}
    </div>
  )
}
