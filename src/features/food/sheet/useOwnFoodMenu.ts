import { useRouter } from 'next/navigation'
import type { SheetFood } from '@/components/food'
import type { MenuItem } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'

// What can be done with a food the person made. In the sheet of an entry, copy and delete are about the entry.
export function useOwnFoodMenu(food: SheetFood, isLogged: boolean, onClose: () => void): MenuItem[] {
  const { t, user } = useApp()
  const router = useRouter()
  const change = useChange()
  const { foodId: id, name, source, createdBy } = food
  if (!id || source !== 'user' || createdBy !== user.id) return []

  function go(address: string): void {
    onClose()
    router.push(address)
  }
  function remove(foodId: string): void {
    onClose()
    void change({
      changed: foods,
      work: () => ask(foods.remove, { params: { id: foodId } }),
      done: t('common.deleted'),
      about: tidyName(name),
      icon: 'trash',
      undo: () => ask(foods.restore, { params: { id: foodId } }),
    })
  }
  return [
    { label: t('food.edit'), icon: 'pencil', onClick: () => go(`/contribute?edit=${id}`) },
    !isLogged && { label: t('common.duplicate'), icon: 'copy', onClick: () => go(`/contribute?copy=${id}`) },
    !isLogged && { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => remove(id) },
  ]
}
