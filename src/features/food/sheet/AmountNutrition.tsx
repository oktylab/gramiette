'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/food'
import { MACROS } from '@/components/food/macros'
import { Bar } from '@/components/ui'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { useLeft } from '@/features/food/useLeft'
import { useApp } from '@/page/app/useApp'
import type { Measured } from '@/rules/foods/portionSize'

const TENTHS_BELOW = 10

interface AmountNutritionProps {
  nutrients: NutrientMap
  flags?: NutrientFlags | undefined
  /** an estimate */
  about?: boolean
  /** when the unit does not say it */
  weight?: Measured | null
  date: string
  /** what the entry being changed counts for already */
  already?: NutrientMap
}

// What an amount gives: its energy, and how much of the day's room each macro takes.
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
          // No room left at all: any of it fills the bar.
          const [value, max] = room === 0 ? [grams ? 1 : 0, 1] : [grams ?? 0, room]
          const text = grams === undefined ? '?' : `${fmt.num(grams, grams < TENTHS_BELOW ? 1 : 0)}\u00a0g`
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
