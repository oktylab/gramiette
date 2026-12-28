import type { ReactElement } from 'react'
import { foodItem, itemFacts, logPicked, useOwnPortions } from '@/components/food'
import { Icon } from '@/components/ui'
import type { DiaryDay } from '@/contracts/diary'
import { habits } from '@/contracts/habits'
import type { MacroTargets } from '@/domain/targets'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { mealAt } from '@/rules/meals/mealTimes'
import { type UsualPortion, usualPortions } from './usualPortions'
import { whatFits } from './whatFits'

interface Props {
  date: string
  totals: DiaryDay['totals']['combined']
  targets: MacroTargets
}

export function Fits({ date, totals, targets }: Props): ReactElement | null {
  const { t, fmt, user } = useApp()
  const own = useOwnPortions()
  const recent = useAnswer(habits.recent, {}).data?.items ?? []
  const left = (code: 'energy' | 'protein'): number | undefined =>
    targets[code] === undefined ? undefined : targets[code] - (totals.totals[code] ?? 0)
  const fitting = totals.count
    ? whatFits(usualPortions(recent, own), { energy: left('energy'), protein: left('protein') })
    : []
  if (!fitting.length) return null
  const facts = { t, num: fmt.num, locale: user.locale, imperial: user.unitSystem === 'imperial', own }
  const log = ({ food }: UsualPortion): void =>
    void logPicked(
      [{ item: foodItem(food), portion: food.last ?? null, guess: false }],
      { date, meal: mealAt(user.settings) },
      { user, t },
    )
  return (
    <section className="sect-b">
      <div className="meal">
        <div className="meal-h">
          <span className="meal-n">{t('today.fits')}</span>
        </div>
        {fitting.map((portion) => (
          <button key={portion.food.id} type="button" className="food-l" onClick={() => log(portion)}>
            <Icon name="plus" />
            <span className="min-w-0 flex-1">
              <span className="food-n">{portion.name}</span>
              <span className="food-s">{itemFacts(foodItem(portion.food), facts).sub}</span>
            </span>
            <span className="num food-v">{portion.energy === undefined ? '' : fmt.energyNum(portion.energy)}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
