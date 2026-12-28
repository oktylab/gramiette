import { type ReactNode, useState } from 'react'
import type { Item, RecipeDto } from '@/components/food/items'
import { SearchField } from '@/components/food/search/SearchField'
import { SearchResults } from '@/components/food/search/SearchResults'
import { useFoodSearch } from '@/components/food/search/useFoodSearch'
import { useItems } from '@/components/food/useItems'
import type { Food } from '@/contracts/foods'
import { LastEaten } from './LastEaten'
import { ScanButton } from './ScanButton'
import { ScanPane } from './ScanPane'

export interface Picking {
  onPick: (food: Food) => void
  /** offers the person's recipes as well */
  onRecipe?: (recipe: RecipeDto) => void
  /** the id of a recipe that is not offered */
  without?: string
  initialQuery?: string
  /** with the camera */
  scan?: boolean
}

export function PickerBody({ initialQuery = '', onPick, onRecipe, without, scan }: Picking): ReactNode {
  const found = useFoodSearch({ initial: initialQuery, own: Boolean(onRecipe) })
  const items = useItems()
  const [isScanning, setIsScanning] = useState(false)
  const canPick = (item: Item): boolean =>
    item.kind === 'food' || (item.kind === 'recipe' && item.recipe.id !== without)
  const search = { ...found, items: found.items.filter(canPick) }

  function pick(item: Item): void {
    if (item.kind === 'food') onPick(item.food)
    if (item.kind === 'recipe') onRecipe?.(item.recipe)
  }

  return (
    <>
      <SearchField
        autoFocus
        value={search.q}
        onChange={search.setQ}
        end={scan && <ScanButton isScanning={isScanning} onClick={() => setIsScanning(!isScanning)} />}
      />
      {isScanning && (
        <ScanPane
          onFood={(food) => {
            setIsScanning(false)
            onPick(food)
          }}
        />
      )}
      {!isScanning && !search.active && <LastEaten items={items} onPick={onPick} />}
      {!isScanning && search.active && (
        <SearchResults search={search} items={items} row={(item) => ({ onOpen: () => pick(item) })} />
      )}
    </>
  )
}
