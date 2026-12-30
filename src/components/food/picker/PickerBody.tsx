import { type ReactElement, useState } from 'react'
import type { Portion } from '@/domain/food'
import { type Item, itemId, type RecipeDto } from '@/components/food/item/items'
import { Later, SearchField } from '@/components/ui'
import { SearchResults } from '@/components/food/search/SearchResults'
import { useFoodSearch } from '@/components/food/search/useFoodSearch'
import type { ItemRowProps } from '@/components/food/row/ItemRow'
import { useItems } from '@/components/food/item/useItems'
import type { Food } from '@/contracts/foods'
import { LastEaten } from './LastEaten'
import { ScanButton } from './ScanButton'
import { ScanPane } from './ScanPane'

type RowActions = Pick<ItemRowProps, 'onOpen' | 'onAdd' | 'isIn'>

export interface Picking {
  onPick: (food: Food) => void
  /** gives every row a plus, which takes the food as it is mostly eaten and leaves the list open */
  onAdd?: ((item: Item, portion: Portion | null) => void) | undefined
  /** the ids of what was taken already; the plus of such a food gives it back */
  chosen?: ReadonlySet<string>
  /** offers the person's recipes as well */
  onRecipe?: (recipe: RecipeDto) => void
  /** the id of a recipe that is not offered */
  without?: string
  initialQuery?: string
  /** with the camera */
  scan?: boolean
}

export function PickerBody({
  initialQuery = '',
  onPick,
  onAdd,
  chosen,
  onRecipe,
  without,
  scan,
}: Picking): ReactElement {
  const found = useFoodSearch({ initial: initialQuery, own: Boolean(onRecipe) })
  const items = useItems()
  const [isScanning, setIsScanning] = useState(false)
  const canPick = (item: Item): boolean => item.kind === 'food' || item.recipe.id !== without
  const search = { ...found, items: found.items.filter(canPick) }

  function pick(item: Item): void {
    if (item.kind === 'food') onPick(item.food)
    else onRecipe?.(item.recipe)
  }

  const rowOf = (item: Item): RowActions => ({
    onOpen: () => pick(item),
    ...(onAdd && { onAdd: () => onAdd(item, items.facts(item).portion), isIn: chosen?.has(itemId(item)) ?? false }),
  })

  return (
    <>
      <SearchField
        autoFocus={!onAdd}
        value={search.q}
        onChange={search.setQ}
        end={scan && <ScanButton isScanning={isScanning} onClick={() => setIsScanning(!isScanning)} />}
      />
      {isScanning && (
        <ScanPane
          onClose={() => setIsScanning(false)}
          onFood={(food) => {
            setIsScanning(false)
            onPick(food)
          }}
        />
      )}
      {!isScanning && !search.active && (
        <Later>
          <LastEaten items={items} row={rowOf} />
        </Later>
      )}
      {!isScanning && search.active && <SearchResults search={search} items={items} row={rowOf} />}
    </>
  )
}
