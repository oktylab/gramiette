'use client'
import { type ReactElement, useState } from 'react'
import { DetailHead, Row } from '@/components/ui'
import type { ListedMeal } from '@/contracts/savedMeals'
import { MealSheet } from '@/features/food'
import { nutrientsOf } from '@/features/library/nutrientsOf'
import { Totals } from '@/features/library/Totals'
import { useAmountText } from '@/features/library/useAmountText'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { tidyName } from '@/page/format/foodName'
import { mealAt } from '@/rules/meals/mealTimes'
import { useMealMenu } from './useMealMenu'

interface MealViewProps {
  meal: ListedMeal
  /** it stands beside the list, not on a page of its own */
  pane?: boolean
  onGone: () => void
}

export function MealView({ meal, pane, onGone }: MealViewProps): ReactElement {
  const { t, fmt, user } = useApp()
  const amountText = useAmountText()
  const menu = useMealMenu({ onGone, canShare: true })
  const [isAdding, setAdding] = useState(false)
  const [at, setAt] = useState(() => ({ date: localISO(), meal: mealAt(user.settings) }))
  const { items, totals } = meal
  return (
    <>
      <DetailHead
        title={meal.name}
        sub={t(items.length === 1 ? 'library.foods.one' : 'library.foods', { n: items.length })}
        back="/library"
        pane={pane}
        menu={menu(meal)}
      />
      <div className={pane ? 'grid gap-[var(--gap)]' : 'lib-detail'}>
        <section className="card lib-sum">
          <Totals nutrients={totals.totals} flags={totals.flags} />
          <button type="button" className="btn primary" onClick={() => setAdding(true)}>
            {t('library.addTo')}
          </button>
        </section>
        <div className="sect-b">
          {items.map(({ name, amount, unit, snapshot }, index) => {
            const energy = nutrientsOf(snapshot, amount, unit)?.energy
            return (
              <Row
                key={index}
                title={<span className="clamp">{tidyName(name)}</span>}
                subtitle={amountText(snapshot, amount, unit)}
                value={energy === undefined ? '?' : fmt.energyNum(energy)}
              />
            )
          })}
        </div>
      </div>
      <MealSheet meal={isAdding ? meal : null} at={at} onAt={setAt} onClose={() => setAdding(false)} />
    </>
  )
}
