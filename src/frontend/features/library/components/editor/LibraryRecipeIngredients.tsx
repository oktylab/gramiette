import { type ReactElement, useState } from 'react'
import type { Portion } from '@/shared/schemas/foods/food'
import { FoodPickerSheet } from '@/frontend/components/foods/picker/FoodPickerSheet'
import { FoodNewRow } from '@/frontend/components/foods/row/FoodNewRow'
import { UiSection } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { type FoodSheetFood, sheetFoodFromFood } from '@/frontend/utils/foods/foodSheetFood'
import { type LibraryDraftLine, lineOfFood } from '@/frontend/features/library/utils/libraryRecipeDraft'
import { LibraryIngredientRow } from './LibraryIngredientRow'
import { LibraryIngredientSheet } from './LibraryIngredientSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryRecipeIngredientsProps {
  recipeId?: string | undefined
  lines: LibraryDraftLine[]
  onPut: (line: LibraryDraftLine) => void
  onRemove: (line: LibraryDraftLine) => void
  isNew: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryRecipeIngredients({
  recipeId,
  lines,
  onPut,
  onRemove,
  isNew,
}: LibraryRecipeIngredientsProps): ReactElement {
  const { t, user } = useApp()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [picking, setPicking] = useState<{ instead?: LibraryDraftLine } | null>(isNew ? {} : null)
  const opened = lines.find(({ key }) => key === openKey)
  const instead = picking?.instead
  const chosen = new Set(lines.flatMap(({ food }) => food.id ?? []))

  function put(
    food: FoodSheetFood,
    placed: { instead?: LibraryDraftLine | undefined; portion?: Portion | null },
  ): LibraryDraftLine {
    const key = placed.instead?.key ?? crypto.randomUUID()
    const line = lineOfFood(food, { imperial: user.unitSystem === 'imperial', key, ...placed }, t)
    onPut(line)
    return line
  }

  function toggle(item: FoodItem, portion: Portion | null): void {
    const line = lines.find(({ food }) => food.id === item.id)
    if (line) onRemove(line)
    else put(sheetFoodFromFood(item), { portion })
  }

  function take(food: FoodSheetFood, inPlaceOf = instead): void {
    const { key } = put(food, { instead: inPlaceOf })
    setPicking(null)
    setOpenKey(key)
  }

  return (
    <>
      <UiSection title={t('library.ingredients')}>
        {lines.map((line) => (
          <LibraryIngredientRow
            key={line.key}
            line={line}
            onChange={onPut}
            onOpen={() => setOpenKey(line.key)}
            onRemove={() => onRemove(line)}
          />
        ))}
        <div data-needs="lines">
          <FoodNewRow icon="plus" title={t('library.addIngredient')} onClick={() => setPicking({})} />
        </div>
      </UiSection>
      {opened && (
        <LibraryIngredientSheet
          key={opened.food.id}
          line={opened}
          onChange={onPut}
          onMade={(food) => take(sheetFoodFromFood(food), opened)}
          onClose={() => setOpenKey(null)}
          onRemove={() => {
            setOpenKey(null)
            onRemove(opened)
          }}
          onReplace={() => {
            setOpenKey(null)
            setPicking({ instead: opened })
          }}
        />
      )}
      <FoodPickerSheet
        isOpen={!!picking}
        onClose={() => setPicking(null)}
        onPick={(food) => take(sheetFoodFromFood(food))}
        onAdd={instead ? undefined : toggle}
        chosen={chosen}
        without={recipeId}
        canScan
      />
    </>
  )
}
