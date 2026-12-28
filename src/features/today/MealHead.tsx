import Link from 'next/link'
import type { ReactElement } from 'react'
import { Icon, Menu } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { EatenAmount } from './EatenAmount'
import type { Meal, Open } from './opened'

interface Props {
  date: string
  meal: Meal
  /** kcal */
  goal: number | null
  onOpen: Open
}

export function MealHead({ date, meal, goal, onOpen }: Props): ReactElement {
  const { t, fmt } = useApp()
  const { id, name, entries, subtotal } = meal
  const ofGoal = (v: string): string => (goal === null ? v : t('today.vOf', { v, goal: fmt.energyNum(goal) }))
  const menu = [
    { icon: 'calendar', label: t('today.meal.copyTo'), onClick: () => onOpen({ is: 'copyMeal', meal }) },
    { icon: 'bookmark', label: t('today.meal.save'), onClick: () => onOpen({ is: 'saveMeal', meal }) },
  ]
  return (
    <div className="meal-h">
      <div className="meal-m">
        {entries.length > 0 ? (
          <Menu items={menu} label={name} className="meal-n">
            <span>{name}</span>
            <Icon name="chevronDown" />
          </Menu>
        ) : (
          <span className="meal-n">{name}</span>
        )}
        {(entries.length > 0 || goal !== null) && (
          <span className="meal-v num">
            <EatenAmount eaten={subtotal} code="energy" show={fmt.energyNum} within={ofGoal} />
          </span>
        )}
      </div>
      <Link
        href={`/add?date=${date}&meal=${id}`}
        className="iconbtn bare sm"
        aria-label={t('today.add.aria', { meal: name })}
      >
        <Icon name="plus" />
      </Link>
    </div>
  )
}
