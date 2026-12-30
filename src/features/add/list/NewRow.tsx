'use client'
import type { ReactElement } from 'react'
import { Icon, Menu, RowText } from '@/components/ui'
import { openPage } from '@/page/address/openPage'
import { useApp } from '@/page/app/useApp'

export function NewRow(): ReactElement {
  const { t } = useApp()
  const items = [
    { label: t('food.create'), icon: 'apple', onClick: () => openPage('/contribute') },
    { label: t('food.createRecipe'), icon: 'bowl', onClick: () => openPage('/recipes/new') },
  ]
  return (
    <Menu className="lrow tap fadd-new" label={t('food.createAny')} items={items}>
      <span className="fpic">
        <Icon name="plus" className="solid" />
      </span>
      <RowText title={t('food.createAny')} />
    </Menu>
  )
}
