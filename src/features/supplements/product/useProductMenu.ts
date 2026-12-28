import { useRouter } from 'next/navigation'
import type { MenuItem } from '@/components/ui'
import type { StackItem } from '@/contracts/stack'
import type { Supplement } from '@/contracts/supplements'
import { isOwn } from '@/features/supplements/isOwn'
import { useItemEntries } from '@/features/supplements/useItemEntries'
import { useApp } from '@/page/app/useApp'

interface MenuOf {
  supplement: Supplement
  /** its line in the list of the person, when it is there */
  item: StackItem | null
  onOtherDose: () => void
  onGone: () => void
}

export function useProductMenu({ supplement, item, onOtherDose, onGone }: MenuOf): MenuItem[] {
  const { t } = useApp()
  const router = useRouter()
  const entries = useItemEntries()
  const edit = (): void => router.push(`/supplements/new?edit=${supplement.id}`)
  return [
    { label: t('supplements.otherDose'), icon: 'clock', onClick: onOtherDose },
    item && entries.star(item),
    isOwn(supplement) && { label: t('common.edit'), icon: 'pencil', onClick: edit },
    item && entries.pause(item),
    item && entries.remove(item, onGone),
    entries.deleteOwn(supplement, onGone),
  ]
}
