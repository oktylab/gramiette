'use client'
import { type ReactElement, useState } from 'react'
import { FoodRow, missingWords } from '@/components/food'
import { useApp } from '@/page/app/useApp'
import { amountText } from '@/page/format/amountText'
import { foodIcon } from '@/rules/foods/foodIcon'
import { isReady, type Line, lineNumbers, nameOf } from './line'
import { LineSheet } from './LineSheet'
import type { Lines } from './useLines'

interface LineListProps {
  list: Lines
  date: string
}

export function LineList({ list, date }: LineListProps): ReactElement {
  const { t, fmt, user } = useApp()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const openLine = list.lines.find(({ key }) => key === openKey)
  const spoken = { t, num: fmt.num, imperial: user.unitSystem === 'imperial' }

  function sub({ meal, food, amount: { amount, unit }, prepared }: Line): string {
    if (meal) return t(meal.items.length === 1 ? 'food.oneFood' : 'food.nFoods', { n: meal.items.length })
    if (food && prepared === 'asks') return missingWords(null, food.basis, t) ?? ''
    return food && amount !== null ? amountText({ amount, unit }, food.basis, spoken) : t('food.howMuch')
  }

  return (
    <>
      <div className="sect-b">
        {list.lines.map((line) => {
          const { nutrients, flags } = lineNumbers(line) ?? {}
          return (
            <FoodRow
              key={line.key}
              name={nameOf(line, user.locale)}
              icon={line.food?.icon ?? foodIcon(nameOf(line, user.locale))}
              pic={line.food?.imageUrl}
              sub={sub(line)}
              note={isReady(line) ? undefined : ''}
              kcal={nutrients?.energy}
              least={flags?.energy === 'partial'}
              about={line.isGuess}
              onOpen={() => setOpenKey(line.key)}
              swipe={{ icon: 'xmark', label: t('food.remove'), run: () => list.remove(line.key), removes: true }}
            />
          )
        })}
      </div>
      {openLine && (
        <LineSheet
          key={openLine.key}
          line={openLine}
          date={date}
          onClose={() => setOpenKey(null)}
          onChange={(change) => list.change(openLine.key, change)}
          onRemove={() => {
            setOpenKey(null)
            list.remove(openLine.key)
          }}
        />
      )}
    </>
  )
}
