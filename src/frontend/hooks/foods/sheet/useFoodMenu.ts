import { useMutation } from '@tanstack/react-query'
import { type Entry, PackInput } from '@/shared/schemas/diary/diaryEntries'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodEntryRemove } from '@/frontend/hooks/foods/log/useFoodEntryRemove'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { tidyName } from '@/frontend/utils/format/formatFoodName'
import { diaryMutations } from '@/frontend/queries/diaryMutations'
import { foodMutations } from '@/frontend/queries/foodMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodMenuActs {
  ownId: string | null
  open: (address: string) => void
  unpack: (entry: Entry) => void
  duplicate: (entry: Entry) => void
  remove: (entry: Entry) => void
  removeFood: (id: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodMenu({ foodId, name, source, createdBy }: FoodSheetFood, onClose: () => void): FoodMenuActs {
  const { t, user } = useApp()
  const { mutate: duplicate } = useMutation(diaryMutations.duplicate())
  const removeEntry = useFoodEntryRemove()
  const { mutate: pack } = useMutation(diaryMutations.pack())
  const { mutate: unpack } = useMutation({
    ...diaryMutations.unpack(),
    onSuccess: ({ was, entries }, entry) => {
      const again = (): void => pack(PackInput.parse({ was, entryIds: entries.map(({ id }) => id) }))
      noticeToasts.show(t('food.unpacked'), {
        about: tidyName(entry.name),
        icon: 'list',
        action: noticeUndo(t, again),
      })
      onClose()
    },
  })
  const { mutate: restoreFood } = useMutation(foodMutations.restore())
  const { mutate: removeFood } = useMutation({
    ...foodMutations.remove(),
    onSuccess: (_answer, id) =>
      noticeToasts.show(t('common.deleted'), {
        about: tidyName(name),
        icon: 'trash',
        action: noticeUndo(t, () => restoreFood(id)),
      }),
  })

  function afterClose(act: () => void): void {
    onClose()
    act()
  }

  return {
    ownId: source === 'user' && createdBy === user.id ? foodId : null,
    open: (address) => afterClose(() => openPage(address)),
    unpack,
    duplicate: ({ id }) => afterClose(() => duplicate(id)),
    remove: (entry) => afterClose(() => removeEntry(entry)),
    removeFood: (id) => afterClose(() => removeFood(id)),
  }
}
