import { isForPrepared } from '@/components/food/item/sheetFood'
import type { Item } from '@/components/food/item/item'
import type { ItemRowProps } from '@/components/food/row/ItemRow'

export type AddRow = (item: Item) => Omit<ItemRowProps, 'item' | 'items'>

interface RowActs {
  open: () => void
  add: () => Promise<boolean>
}

export function addRow(item: Item, { open, add }: RowActs): ReturnType<AddRow> {
  const mustOpen = item.kind === 'food' && isForPrepared(item.food)
  const openInstead = (): boolean => {
    open()
    return false
  }
  return {
    onOpen: open,
    onAdd: mustOpen ? openInstead : add,
  }
}
