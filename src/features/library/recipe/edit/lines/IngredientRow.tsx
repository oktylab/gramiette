'use client'
import type { ReactElement } from 'react'
import { FoodPic, missingWords } from '@/components/food'
import { NumberField, SwipeRow } from '@/components/ui'
import { nutrientsOf } from '@/features/library/nutrientsOf'
import { useAmountText } from '@/features/library/useAmountText'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { WRITTEN_UNITS } from './IngredientRow.const'
import type { DraftLine } from '@/features/library/recipe/edit/recipeDraft'

interface IngredientRowProps {
  line: DraftLine
  onChange: (line: DraftLine) => void
  onOpen: () => void
  onRemove: () => void
}

// As a recipe is written down: the food, and how much of it, which is typed where it stands.
export function IngredientRow({ line, onChange, onOpen, onRemove }: IngredientRowProps): ReactElement {
  const { t, fmt } = useApp()
  const amountText = useAmountText()
  const { food, amount, unit } = line
  const { basis, prepared, icon, imageUrl } = food
  const name = tidyName(line.name)
  const question = prepared === 'asks' ? missingWords(null, basis, t) : null
  const energy = nutrientsOf(basis, amount, unit)?.energy
  const under = energy === undefined ? t('library.noEnergy') : `${fmt.energyNum(energy)} ${fmt.energyUnit}`
  return (
    <SwipeRow onDelete={onRemove} deleteLabel={t('library.remove')}>
      <div className="frow">
        <button type="button" className="frow-b" onClick={onOpen}>
          <FoodPic key={imageUrl} src={imageUrl} icon={icon} />
          <span className="lrow-m">
            <span className="lrow-t clamp">{name}</span>
            <span className="lrow-s num">{question ?? (amount ? under : t('library.setAmount'))}</span>
          </span>
        </button>
        {WRITTEN_UNITS.includes(unit) ? (
          <NumberField
            takesSums
            label={`${name}, ${unit}`}
            unit={unit === 'fl_oz' ? 'fl oz' : unit}
            value={amount}
            onChange={(next) => onChange({ ...line, amount: next })}
          />
        ) : (
          <button type="button" className="val num" onClick={onOpen}>
            <span className="truncate">{amount ? amountText(basis, amount, unit) : t('library.amount')}</span>
          </button>
        )}
      </div>
    </SwipeRow>
  )
}
