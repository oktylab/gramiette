'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/nutrients/LeastText'
import { MACROS } from '@/components/nutrients/macros'
import { Bar } from '@/components/ui'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import type { Measured } from '@/rules/foods/measure'
import { useLeft } from './useLeft'

interface AmountNutritionProps {
  nutrients: NutrientMap
  flags?: NutrientFlags | undefined
  about?: boolean
  weight?: Measured | null
  date: string
  already?: NutrientMap
}

export function AmountNutrition(props: AmountNutritionProps): ReactElement {
  const { nutrients, flags = {}, about, weight, date, already } = props
  const { t, fmt } = useApp()
  const left = useLeft(date)
  const { energy } = nutrients
  return (
    <div className="grid gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <div className="fig fnut-e num">
          {about && <i>~</i>}
          {energy === undefined ? '?' : <LeastText text={fmt.energyNum(energy)} isLeast={flags.energy === 'partial'} />}
          <small>{fmt.energyUnit}</small>
        </div>
        {weight && <span className="muted num">{fmt.grams(weight.quantity, weight.unit)}</span>}
      </div>
      <div className="fthree">
        {MACROS.map(({ code, color }) => {
          const grams = nutrients[code]
          const free = left(code)
          const room = free === null ? null : Math.max(free + (already?.[code] ?? 0), 0)
          const [value, max] = room === 0 ? [grams ? 1 : 0, 1] : [grams ?? 0, room]
          const text = grams === undefined ? '?' : `${fmt.amount(grams)}\u00a0g`
          return (
            <div key={code} className="grid min-w-0 content-start gap-1.5">
              <Bar size="thin" color={color} value={value} max={max} label={t(`nutrient.${code}`)} />
              <span className="num font-[550]">
                <LeastText text={text} isLeast={flags[code] === 'partial'} />
              </span>
              <span className="small muted -mt-1 truncate">{t(`nutrient.${code}`)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
