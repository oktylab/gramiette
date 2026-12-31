import { type ReactElement, useState } from 'react'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { UiPanel } from '@/frontend/components/ui'
import { FoodRow } from '@/frontend/components/foods/row/FoodRow'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodAmountText } from '@/frontend/hooks/foods/amount/useFoodAmountText'
import type { FoodLines } from '@/frontend/hooks/foods/sheet/useFoodLines'
import { isReady, type FoodLine, lineNumbers, nameOf } from '@/frontend/utils/foods/foodLines'
import { missingWords } from '@/frontend/utils/foods/foodWeighed'
import { FoodLineSheet } from './FoodLineSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodLineListProps {
  list: FoodLines
  date: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodLineList({ list, date }: FoodLineListProps): ReactElement {
  const { t, user } = useApp()
  const amountText = useFoodAmountText()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const openLine = list.lines.find(({ key }) => key === openKey)

  function sub({ food, amount: { amount, unit }, prepared }: FoodLine): string {
    if (food && prepared === 'asks') return missingWords(null, food.basis, t) ?? ''
    return food && amount !== null ? amountText(food.basis, amount, unit) : t('food.howMuch')
  }

  return (
    <>
      <UiPanel>
        {list.lines.map((line) => {
          const { nutrients, flags } = lineNumbers(line) ?? {}
          return (
            <FoodRow
              key={line.key}
              name={nameOf(line, user.locale)}
              icon={line.food?.icon ?? foodIcons.of(nameOf(line, user.locale))}
              pic={line.food?.imageUrl}
              sub={sub(line)}
              note={isReady(line) ? undefined : ''}
              energy={{ kcal: nutrients?.energy, isLeast: flags?.energy === 'partial', isAbout: line.isGuess }}
              onOpen={() => setOpenKey(line.key)}
              swipe={{ icon: 'xmark', label: t('food.remove'), run: () => list.remove(line.key), isRemoval: true }}
            />
          )
        })}
      </UiPanel>
      {openLine && (
        <FoodLineSheet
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
