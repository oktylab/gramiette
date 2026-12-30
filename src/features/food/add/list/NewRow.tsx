'use client'
import type { ReactElement } from 'react'
import { Icon, Menu, RowText } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { openPage } from '@/page/address/address'

// The two things a person can make, behind the first row of what they made.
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
