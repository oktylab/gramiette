'use client'
import { type ReactElement, useState } from 'react'
import { type SheetFood, sheetFoodFromFood, sheetFoodFromRecipe } from '@/components/food/item/sheetFood'
import { type Item, itemId } from '@/components/food/item/item'
import { FoodPicker } from '@/components/food/picker/FoodPicker'
import { Icon, RowText, Section } from '@/components/ui'
import type { Portion } from '@/domain/food'
import { useApp } from '@/page/app/useApp'
import { IngredientRow } from './IngredientRow'
import { IngredientSheet } from './IngredientSheet'
import { type DraftLine, lineOfFood } from './recipeDraft'

interface RecipeIngredientsProps {
  recipeId: string | undefined
  lines: DraftLine[]
  onPut: (line: DraftLine) => void
  onRemove: (line: DraftLine) => void
  isNew: boolean
}

interface Picking {
  instead?: DraftLine
}

export function RecipeIngredients({ recipeId, lines, onPut, onRemove, isNew }: RecipeIngredientsProps): ReactElement {
  const { t, user } = useApp()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [picking, setPicking] = useState<Picking | null>(isNew ? {} : null)
  const opened = lines.find(({ key }) => key === openKey)
  const instead = picking?.instead
  const chosen = new Set(lines.flatMap(({ food }) => food.id ?? []))

  function put(food: SheetFood, chosen: { instead?: DraftLine | undefined; portion?: Portion | null }): DraftLine {
    const line = lineOfFood(food, { imperial: user.unitSystem === 'imperial', ...chosen }, t)
    onPut(line)
    return line
  }
  function toggle(item: Item, portion: Portion | null): void {
    const line = lines.find(({ food }) => food.id === itemId(item))
    if (line) onRemove(line)
    else put(item.kind === 'food' ? sheetFoodFromFood(item.food) : sheetFoodFromRecipe(item.recipe, t), { portion })
  }
  function take(food: SheetFood, inPlaceOf = instead): void {
    const { key } = put(food, { instead: inPlaceOf })
    setPicking(null)
    setOpenKey(key)
  }

  return (
    <>
      <Section title={t('library.ingredients')}>
        {lines.map((line) => (
          <IngredientRow
            key={line.key}
            line={line}
            onChange={onPut}
            onOpen={() => setOpenKey(line.key)}
            onRemove={() => onRemove(line)}
          />
        ))}
        <div data-needs="lines">
          <button type="button" className="lrow tap fadd-new" onClick={() => setPicking({})}>
            <span className="fpic">
              <Icon name="plus" className="solid" />
            </span>
            <RowText title={t('library.addIngredient')} />
          </button>
        </div>
      </Section>
      {opened && (
        <IngredientSheet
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
      <FoodPicker
        open={!!picking}
        onClose={() => setPicking(null)}
        onPick={(food) => take(sheetFoodFromFood(food))}
        onRecipe={(recipe) => take(sheetFoodFromRecipe(recipe, t))}
        onAdd={instead ? undefined : toggle}
        chosen={chosen}
        without={recipeId}
        scan
      />
    </>
  )
}
