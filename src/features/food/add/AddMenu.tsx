'use client'
import { useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { Menu } from '@/components/ui'
import { type Order, ORDERS } from '@/config/settings/food'
import { useApp } from '@/page/app/useApp'
import type { AddSettings } from './useAddSettings'

interface AddMenuProps {
  settings: AddSettings
  onSeveral: () => void
}

export function AddMenu({ settings, onSeveral }: AddMenuProps): ReactElement {
  const { t } = useApp()
  const isAsked = useSearchParams().has('menu')
  const { setView, order, hasKeyboard, keep } = settings
  function sortBy(next: Order): void {
    keep({ order: next })
    setView('recent')
  }
  return (
    <Menu
      opened={isAsked}
      label={t('food.more')}
      items={[
        ...ORDERS.map((name) => ({
          label: t(`food.order.${name}`),
          checked: name === order,
          onClick: () => sortBy(name),
        })),
        'line',
        { label: t('food.several'), icon: 'checkCircle', onClick: onSeveral },
        { label: t('food.keyboard'), checked: hasKeyboard, onClick: () => keep({ keyboard: !hasKeyboard }) },
      ]}
    />
  )
}
