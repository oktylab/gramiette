'use client'
import type { ReactElement } from 'react'
import { FoodPic } from '@/components/food/picture/FoodPic'
import { missingWords } from '@/components/food/amount/weighed'
import { useAmountText } from '@/components/food/amount/useAmountText'
import { NumberField, SwipeRow } from '@/components/ui'
import { tryNutrients } from '@/rules/nutrients/amounts'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import type { DraftLine } from './recipeDraft'

const WRITTEN_UNITS: readonly string[] = ['g', 'kg', 'ml', 'l', 'oz', 'lb', 'fl_oz']

interface IngredientRowProps {
  line: DraftLine
  onChange: (line: DraftLine) => void
  onOpen: () => void
  onRemove: () => void
}

export function IngredientRow({ line, onChange, onOpen, onRemove }: IngredientRowProps): ReactElement {
  const { t, fmt } = useApp()
  const amountText = useAmountText()
  const { food, amount, unit } = line
  const { basis, prepared, icon, imageUrl } = food
  const name = tidyName(line.name)
  const question = prepared === 'asks' ? missingWords(null, basis, t) : null
  const energy = tryNutrients(basis, { amount, unit })?.nutrients.energy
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
