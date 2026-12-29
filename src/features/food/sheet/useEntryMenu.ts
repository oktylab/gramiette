import { useRouter } from 'next/navigation'
import type { SheetFood } from '@/components/food'
import { useRemoveEntry } from '@/components/food/log/useRemoveEntry'
import type { MenuItem } from '@/components/ui'
import { diaryEntries, type Entry, PackInput } from '@/contracts/diaryEntries'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'

// What can be done with a recipe and with an entry. Nothing for a food that is only looked at.
export function useEntryMenu(food: SheetFood, entry: Entry | undefined, onClose: () => void): MenuItem[] {
  const { t } = useApp()
  const router = useRouter()
  const change = useChange()
  const removeEntry = useRemoveEntry()

  // A recipe that was logged becomes its ingredients, in the amounts of the portion eaten.
  async function unpack({ id, name }: Entry): Promise<void> {
    const isUnpacked = await change({
      changed: diaryEntries,
      work: () => ask(diaryEntries.unpack, { params: { id } }),
      done: t('food.unpacked'),
      about: tidyName(name),
      icon: 'list',
      undo: ({ was, entries }) =>
        ask(diaryEntries.pack, { body: PackInput.parse({ was, entryIds: entries.map((made) => made.id) }) }),
    })
    if (isUnpacked) onClose()
  }
  function duplicate({ id }: Entry): void {
    onClose()
    void change({
      changed: diaryEntries,
      work: () => ask(diaryEntries.duplicate, { params: { id }, body: {} }),
    })
  }
  function remove(logged: Entry): void {
    onClose()
    void removeEntry(logged)
  }
  function openRecipe(): void {
    onClose()
    router.push(`/recipes/${food.recipeId}`)
  }

  // A deleted recipe has nothing left to open or to unpack.
  return [
    !!food.recipeId && { label: t('food.openRecipe'), icon: 'bowl', onClick: openRecipe },
    !!food.recipeId &&
      !!entry?.recipeId && { label: t('food.unpack'), icon: 'list', onClick: () => void unpack(entry) },
    !!entry && { label: t('food.duplicate'), icon: 'copy', onClick: () => duplicate(entry) },
    !!entry && 'line',
    !!entry && { label: t('food.delete'), icon: 'trash', danger: true, onClick: () => remove(entry) },
  ]
}
