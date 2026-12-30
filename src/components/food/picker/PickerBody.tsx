import { type ReactElement, useState } from 'react'
import { type Item, itemId, type RecipeDto } from '@/components/food/item/item'
import { useItems } from '@/components/food/item/useItems'
import type { ItemRowProps } from '@/components/food/row/ItemRow'
import { SearchResults } from '@/components/food/search/SearchResults'
import { useFoodSearch } from '@/components/food/search/useFoodSearch'
import { Later, SearchField } from '@/components/ui'
import type { Food } from '@/contracts/foods'
import type { Portion } from '@/domain/food'
import { LastEaten } from './LastEaten'
import { ScanButton } from './ScanButton'
import { ScanPane } from './ScanPane'

type RowActions = Pick<ItemRowProps, 'onOpen' | 'onAdd' | 'isIn'>

export interface Picking {
  onPick: (food: Food) => void
  onAdd?: ((item: Item, portion: Portion | null) => void) | undefined
  chosen?: ReadonlySet<string>
  onRecipe?: (recipe: RecipeDto) => void
  without?: string
  initialQuery?: string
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
