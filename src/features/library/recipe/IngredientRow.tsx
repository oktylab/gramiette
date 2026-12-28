'use client'
import type { ReactElement } from 'react'
import { missingWords } from '@/components/food'
import { Row, SwipeRow } from '@/components/ui'
import { useAmountText } from '@/features/library/useAmountText'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { type DraftFood, type DraftLine, isOpen } from './recipeDraft'

interface IngredientRowProps {
  line: DraftLine
  onOpen: () => void
  onRemove: () => void
}

export function IngredientRow({ line, onOpen, onRemove }: IngredientRowProps): ReactElement {
  const { t } = useApp()
  const amountText = useAmountText()
  const { food, name, amount, unit } = line
  const isDecided = !!food && !!amount && !isOpen(line)
  const missing = food ? toSay(food) : t('library.chooseFood')

  function toSay({ prepared, basis }: DraftFood): string {
    return (prepared === 'asks' && missingWords(null, basis, t)) || t('library.setAmount')
  }
  return (
    <SwipeRow onDelete={onRemove} deleteLabel={t('library.remove')}>
      <Row
        title={<span className="clamp">{food ? tidyName(name) : name}</span>}
        subtitle={isDecided ? food.brand : missing}
        value={isDecided ? amountText(food.basis, amount, unit) : undefined}
        chevron={!isDecided}
        onClick={onOpen}
      />
    </SwipeRow>
  )
}
