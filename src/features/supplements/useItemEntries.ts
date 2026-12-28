import type { StackItem } from '@/contracts/stack'
import { type Supplement, supplements } from '@/contracts/supplements'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { isOwn } from './isOwn'
import { useFeltChange } from './useFeltChange'
import { useStackActions } from './useStackActions'

interface Entry {
  label: string
  icon: string
  onClick: () => void
  danger?: boolean
}

export interface ItemEntries {
  star: (item: StackItem) => Entry
  /** pause it, or take it again */
  pause: (item: StackItem) => Entry
  remove: (item: StackItem, onGone?: () => void) => Entry
  /** false for a product of the app's own list */
  deleteOwn: (supplement: Supplement, onGone: () => void) => Entry | false
}

// What the menu of a supplement offers, in the list and on its page.
export function useItemEntries(): ItemEntries {
  const { t } = useApp()
  const actions = useStackActions()
  const change = useFeltChange()

  // What was taken of it stays in the diary.
  const deleteProduct = ({ id, name }: Supplement): Promise<boolean> =>
    change({
      changed: supplements,
      work: () => ask(supplements.remove, { params: { id } }),
      done: t('common.deleted'),
      about: name,
      icon: 'trash',
      undo: ({ undo }) => ask(supplements.restore, { body: undo }),
    })

  return {
    star: (item) => ({
      label: t(item.favourite ? 'supplements.unstar' : 'supplements.star'),
      icon: item.favourite ? 'starFill' : 'star',
      onClick: () => void actions.change(item, { favourite: !item.favourite }),
    }),
    pause: (item) =>
      item.active
        ? { label: t('supplements.pause'), icon: 'pause', onClick: () => void actions.pause(item) }
        : { label: t('supplements.resume'), icon: 'play', onClick: () => void actions.change(item, { active: true }) },
    remove: (item, onGone) => ({
      label: t('supplements.remove'),
      icon: 'minus',
      onClick: () => void actions.remove(item).then((isGone) => isGone && onGone?.()),
    }),
    deleteOwn: (supplement, onGone) =>
      isOwn(supplement) && {
        label: t('common.delete'),
        icon: 'trash',
        danger: true,
        onClick: () => void deleteProduct(supplement).then((isGone) => isGone && onGone()),
      },
  }
}
