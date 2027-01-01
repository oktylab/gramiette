import type { ReactElement } from 'react'
import type { Measured } from '@/shared/calculations/foods/measure'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import type { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { NutrientLeastText } from '@/frontend/components/nutrients/NutrientLeastText'
import { UiBar, UiFigure } from '@/frontend/components/ui'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodLeft } from '@/frontend/hooks/foods/amount/useFoodLeft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodAmountNutritionProps {
  nutrients: NutrientMap
  flags?: NutrientFlags | undefined
  isAbout?: boolean
  weight?: Measured | null
  date: string
  already?: NutrientMap | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodAmountNutrition(props: FoodAmountNutritionProps): ReactElement {
  const { nutrients, flags = {}, isAbout, weight, date, already } = props
  const { t, fmt } = useApp()
  const left = useFoodLeft(date)
  const { energy } = nutrients
  return (
    <div className="grid gap-16">
      <div className="flex items-baseline justify-between gap-12">
        <UiFigure look="portion" unit={fmt.energyUnit}>
          {isAbout && <span className="text-label-3">~</span>}
          {energy === undefined ? (
            '?'
          ) : (
            <NutrientLeastText text={fmt.energyNum(energy)} isLeast={flags.energy === 'partial'} />
          )}
        </UiFigure>
        {weight && <span className="text-label-2 tabular-nums">{fmt.grams(weight.quantity, weight.unit)}</span>}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,4.9rem),1fr))] gap-8">
        {MACRO_CODES.map((code) => {
          const grams = nutrients[code]
          const free = left(code)
          const room = free === null ? null : Math.max(free + (already?.[code] ?? 0), 0)
          const [value, max] = room === 0 ? [grams ? 1 : 0, 1] : [grams ?? 0, room]
          const text = grams === undefined ? '?' : `${fmt.amount(grams)}\u00a0g`
          return (
            <div key={code} className="grid min-w-0 content-start gap-6">
              <UiBar isThin color={NUTRIENT_MACRO_COLOR[code]} value={value} max={max} label={t(`nutrient.${code}`)} />
              <span className="font-550 tabular-nums">
                <NutrientLeastText text={text} isLeast={flags[code] === 'partial'} />
              </span>
              <span className="-me-cut -mt-4 truncate pe-cut text-14/1.42 text-label-2">{t(`nutrient.${code}`)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
