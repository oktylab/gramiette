import { useRouter } from 'next/navigation'
import type { MenuItem } from '@/components/ui'
import type { StackItem } from '@/contracts/stack'
import { type Supplement, supplements } from '@/contracts/supplements'
import { isOwn } from '@/features/supplements/isOwn'
import { useFeltChange } from '@/features/supplements/useFeltChange'
import { useStackActions } from '@/features/supplements/useStackActions'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'

interface MenuOf {
  supplement: Supplement
  /** its line in the list of the person, when it is there */
  item: StackItem | null
  onOtherDose: () => void
  onGone: () => void
}

// One way out: an own product is deleted, one of the app's list only leaves the list of the person.
export function useProductMenu({ supplement, item, onOtherDose, onGone }: MenuOf): MenuItem[] {
  const { t } = useApp()
  const router = useRouter()
  const actions = useStackActions()
  const change = useFeltChange()
  const { id, name } = supplement
  const isMine = isOwn(supplement)

  // What was taken of it stays in the diary.
  const deleteProduct = (): Promise<boolean> =>
    change({
      changed: supplements,
      work: () => ask(supplements.remove, { params: { id } }),
      done: t('common.deleted'),
      about: name,
      icon: 'trash',
      undo: ({ undo }) => ask(supplements.restore, { body: undo }),
    })

  const leaveAfter = (work: Promise<boolean>): void => void work.then((isGone) => isGone && onGone())

  return [
    { label: t('supplements.otherDose'), icon: 'clock', onClick: onOtherDose },
    item && {
      label: t(item.favourite ? 'supplements.unstar' : 'supplements.star'),
      icon: item.favourite ? 'starFill' : 'star',
      onClick: () => void actions.change(item, { favourite: !item.favourite }),
    },
    isMine && { label: t('common.edit'), icon: 'pencil', onClick: () => router.push(`/supplements/new?edit=${id}`) },
    item?.active && { label: t('supplements.pause'), icon: 'pause', onClick: () => void actions.pause(item) },
    item &&
      !item.active && {
        label: t('supplements.resume'),
        icon: 'play',
        onClick: () => void actions.change(item, { active: true }),
      },
    isMine && { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => leaveAfter(deleteProduct()) },
    !isMine &&
      item && { label: t('supplements.remove'), icon: 'minus', onClick: () => leaveAfter(actions.remove(item)) },
  ]
}
