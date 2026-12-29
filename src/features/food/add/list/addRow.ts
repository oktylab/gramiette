import { isForPrepared, type Item, type ItemRowProps } from '@/components/food'

export type AddRow = (item: Item) => Omit<ItemRowProps, 'item' | 'items'>

export interface RowActs {
  open: () => void
  add: () => Promise<boolean>
}

// The plus logs the amount of last time at once, the row opens the food.
// A food with values for the prepared product always opens: its sheet says so.
export function addRow(item: Item, { open, add }: RowActs): ReturnType<AddRow> {
  const mustOpen = item.kind === 'food' && isForPrepared(item.food)
  // false: nothing was logged, so the plus shows no check
  const openInstead = (): boolean => {
    open()
    return false
  }
  return {
    onOpen: open,
    onAdd: mustOpen ? openInstead : add,
  }
}
