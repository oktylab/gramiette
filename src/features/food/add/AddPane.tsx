'use client'
import type { ReactElement } from 'react'
import type { EntrySource, SheetFood } from '@/components/food'
import { FoodForm } from '@/features/food/sheet/FoodForm'
import { formKey } from '@/features/food/sheet/formKey'
import { LastSearches } from './LastSearches'

interface AddPaneProps {
  food: SheetFood | null
  date: string
  meal: string
  sourceKind: EntrySource | undefined
  onClose: () => void
  onSearch: (words: string) => void
}

// Beside the list on a wide screen: what is open there, else the last searches.
export function AddPane({ food, onSearch, ...form }: AddPaneProps): ReactElement {
  return (
    <aside className="col fadd-pane">
      {food ? (
        <div className="card">
          <FoodForm key={formKey({ food, ...form })} food={food} placed {...form} />
        </div>
      ) : (
        <LastSearches onSearch={onSearch} />
      )}
    </aside>
  )
}
