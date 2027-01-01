import type { ReactElement } from 'react'
import { tryNutrients } from '@/shared/calculations/nutrients/amounts'
import { FoodPic } from '@/frontend/components/foods/picture/FoodPic'
import { UiNumberField, UiRowText, UiSwipeRow, UiRowPart, UiValueButton } from '@/frontend/components/ui'
import { UI_LINE_LOOKS } from '@/frontend/config/ui/uiRows'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodAmountText } from '@/frontend/hooks/foods/amount/useFoodAmountText'
import { missingWords } from '@/frontend/utils/foods/foodWeighed'
import { tidyName } from '@/frontend/utils/format/formatFoodName'
import type { LibraryDraftLine } from '@/frontend/features/library/utils/libraryRecipeDraft'
import { FoodRowFrame } from '@/frontend/components/foods/row/FoodRowFrame'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryIngredientRowProps {
  line: LibraryDraftLine
  onChange: (line: LibraryDraftLine) => void
  onOpen: () => void
  onRemove: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryIngredientRow({ line, onChange, onOpen, onRemove }: LibraryIngredientRowProps): ReactElement {
  const { t, fmt } = useApp()
  const amountText = useFoodAmountText()
  const { food, amount, unit } = line
  const { basis, prepared, icon, imageUrl } = food
  const name = tidyName(line.name)
  const question = prepared === 'asks' ? missingWords(null, basis, t) : null
  const energy = tryNutrients(basis, { amount, unit })?.nutrients.energy
  const under = energy === undefined ? t('library.noEnergy') : `${fmt.energyNum(energy)} ${fmt.energyUnit}`
  const isWritten = ['g', 'kg', 'ml', 'l', 'oz', 'lb', 'fl_oz'].includes(unit)
  const end = isWritten ? (
    <UiNumberField
      takes={{ sums: true }}
      label={`${name}, ${unit}`}
      unit={unit === 'fl_oz' ? 'fl oz' : unit}
      value={amount}
      onChange={(next) => onChange({ ...line, amount: next })}
    />
  ) : (
    <UiValueButton onClick={onOpen}>
      <span className="-me-cut truncate pe-cut">{amount ? amountText(basis, amount, unit) : t('library.amount')}</span>
    </UiValueButton>
  )
  return (
    <UiSwipeRow
      as={<div className={UI_LINE_LOOKS.picture} />}
      end={{ icon: 'trash', label: t('library.remove'), run: onRemove, isRemoval: true }}
    >
      <FoodRowFrame
        onOpen={onOpen}
        end={<div className="me-bleed flex max-w-[45%] flex-none items-center [--value:6rem]">{end}</div>}
      >
        <FoodPic key={imageUrl} src={imageUrl} icon={icon} />
        <UiRowText isClamped title={name}>
          <UiRowPart look="line" as={<span className="tabular-nums" />}>
            {question ?? (amount ? under : t('library.setAmount'))}
          </UiRowPart>
        </UiRowText>
      </FoodRowFrame>
    </UiSwipeRow>
  )
}
