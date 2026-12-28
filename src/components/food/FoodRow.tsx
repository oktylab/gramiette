import type { ReactNode } from 'react'
import { SwipeRow } from '@/components/ui'
import type { FoodIcon } from '@/domain/foodIcons'
import { useApp } from '@/page/app/useApp'
import { type Add, AddDot } from './AddDot'
import { FoodRowButton } from './FoodRowButton'

export interface SwipeAction {
  icon: string
  label: string
  run: () => void
  /** takes the row away: red, with its own animation */
  removes?: boolean
}

export interface FoodRowProps {
  name: string
  icon: FoodIcon
  /** of the product, instead of the icon */
  pic?: string | null
  /** the amount, with the brand in front if there is one */
  sub?: ReactNode
  /** on a line of its own under the amount, so that nothing cuts it off */
  note?: string
  /** for that amount; undefined shows "?" */
  kcal?: number
  /** something in it does not say its calories */
  least?: boolean
  /** an estimate, shown as "~" */
  about?: boolean
  onOpen?: () => void
  /** the round plus. Answers false when it did not work */
  onAdd?: Add
  /** choosing several: true and false show the tick, undefined is a normal row */
  picked?: boolean
  onHold?: () => void
  /** to the left; to the right does what the plus does */
  swipe?: SwipeAction
  /** at the end of the row instead of the plus: a menu */
  end?: ReactNode
}

// One food in a list, wherever it is: name, amount, energy, and a round plus that logs it at once.
export function FoodRow(props: FoodRowProps): ReactNode {
  const { t } = useApp()
  const { name, picked, onAdd, swipe, end } = props
  const isChoosing = picked !== undefined
  const row = (
    <div className="frow">
      <FoodRowButton {...props} />
      {!isChoosing && (end ?? (onAdd && <AddDot onAdd={onAdd} label={t('food.add', { name })} />))}
    </div>
  )
  if (isChoosing || (!onAdd && !swipe)) return row
  return (
    <SwipeRow
      onCopy={onAdd && (() => void onAdd())}
      copyIcon="plus"
      copyLabel={t('food.log')}
      onDelete={swipe?.run}
      deleteIcon={swipe?.icon}
      deleteLabel={swipe?.label}
      keeps={!swipe?.removes}
    >
      {row}
    </SwipeRow>
  )
}
