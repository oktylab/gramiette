'use client'
import { type ReactElement, useState } from 'react'
import { type SheetFood, sheetFoodFromFood, sheetFoodFromRecipe } from '@/components/food'
import { FoodPicker } from '@/components/food/picker/FoodPicker'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { IngredientRow } from './IngredientRow'
import { IngredientSheet } from './IngredientSheet'
import { lineOfFood } from './lineOfFood'
import { type DraftLine, isOpen } from './recipeDraft'

interface RecipeIngredientsProps {
  /** the recipe that is written, which cannot be its own ingredient */
  recipeId: string | undefined
  lines: DraftLine[]
  onPut: (line: DraftLine) => void
  onRemove: (line: DraftLine) => void
}

interface Picking {
  /** left out for one more ingredient */
  instead?: DraftLine
}

export function RecipeIngredients({ recipeId, lines, onPut, onRemove }: RecipeIngredientsProps): ReactElement {
  const { t, user } = useApp()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [picking, setPicking] = useState<Picking | null>(null)
  const undecidedFirst = [...lines.filter(isOpen), ...lines.filter((line) => !isOpen(line))]
  const opened = lines.find(({ key }) => key === openKey)
  const instead = picking?.instead

  function take(food: SheetFood, inPlaceOf = instead): void {
    const line = lineOfFood(food, { imperial: user.unitSystem === 'imperial', instead: inPlaceOf }, t)
    onPut(line)
    setPicking(null)
    setOpenKey(line.key)
  }

  return (
    <>
      <div className="sect-b">
        {undecidedFirst.map((line) => (
          <IngredientRow
            key={line.key}
            line={line}
            onOpen={() => (line.food ? setOpenKey(line.key) : setPicking({ instead: line }))}
            onRemove={() => onRemove(line)}
          />
        ))}
        <Row icon="plus" title={t('library.addIngredient')} onClick={() => setPicking({})} />
      </div>
      {opened?.food && (
        <IngredientSheet
          key={opened.food.id}
          line={opened}
          food={opened.food}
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
      <FoodPicker
        open={!!picking}
        onClose={() => setPicking(null)}
        onPick={(food) => take(sheetFoodFromFood(food))}
        onRecipe={(recipe) => take(sheetFoodFromRecipe(recipe, t))}
        without={recipeId}
        initialQuery={instead && !instead.food ? instead.name : ''}
        scan
      />
    </>
  )
}
