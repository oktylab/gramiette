import { useRouter } from 'next/navigation'
import type { Item, ItemRowProps } from '@/components/food'
import { Menu, type MenuItem } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { useChange } from '@/page/api/useChange'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'

type ListedFood = Extract<Item, { kind: 'food' }>['food']
export type FoodRowOf = (item: Item) => Omit<ItemRowProps, 'item' | 'items'>

// Each list here is of one kind, so no row says which. A food of the shared list is copied from its sheet.
export function useFoodRow(onOpen: (food: ListedFood) => void): FoodRowOf {
  const { t, user } = useApp()
  const router = useRouter()
  const change = useChange()

  const remove = ({ id, name }: ListedFood): Promise<boolean> =>
    change({
      changed: foods,
      work: () => ask(foods.remove, { params: { id } }),
      done: t('common.deleted'),
      about: tidyName(name),
      icon: 'trash',
      undo: () => ask(foods.restore, { params: { id } }),
    })
  const menuOf = (food: ListedFood): MenuItem[] => [
    { label: t('common.edit'), icon: 'pencil', onClick: () => router.push(`/contribute?edit=${food.id}`) },
    { label: t('library.copyFood'), icon: 'copy', onClick: () => router.push(`/contribute?copy=${food.id}`) },
    { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => void remove(food) },
  ]

  return (item) => {
    if (item.kind !== 'food') return {}
    const { food } = item
    const isOwn = food.source === 'user' && food.createdBy === user.id
    return {
      marked: false,
      onOpen: () => onOpen(food),
      end: isOwn && <Menu items={menuOf(food)} label={t('library.more')} />,
    }
  }
}
