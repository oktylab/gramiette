import type { ReactElement, ReactNode } from 'react'
import { SwipeRow } from '@/components/ui'
import type { FoodIcon } from '@/domain/foodIcons'
import { useApp } from '@/page/app/useApp'
import { type Add, AddDot } from './AddDot'
import { FoodRowButton } from './FoodRowButton'

export interface SwipeAction {
  icon: string
  label: string
  run: () => void
  removes?: boolean
}

export interface FoodRowProps {
  name: string
  icon: FoodIcon
  pic?: string | null
  sub?: ReactNode
  note?: string
  kcal?: number
  least?: boolean
  about?: boolean
  onOpen?: () => void
  onAdd?: Add
  isIn?: boolean
  swipe?: SwipeAction
  end?: ReactNode
}

export function FoodRow(props: FoodRowProps): ReactElement {
  const { t } = useApp()
  const { name, onAdd, isIn, swipe, end } = props
  const row = (
    <div className="frow">
      <FoodRowButton {...props} />
      {end ?? (onAdd && <AddDot onAdd={onAdd} label={t('food.add', { name })} isIn={isIn} />)}
    </div>
  )
  if (!onAdd && !swipe) return row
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
