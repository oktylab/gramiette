'use client'
import type { ReactElement } from 'react'
import { Empty, Row } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { useDeleted } from './useDeleted'

export function DeletedFoods(): ReactElement {
  const { t } = useApp()
  const change = useChange()
  const { items } = useDeleted()
  if (!items.length) return <Empty icon="trash" title={t('library.noDeleted')} />

  const restore = (id: string, name: string): Promise<boolean> =>
    change({
      changed: foods,
      work: () => ask(foods.restore, { params: { id } }),
      done: t('library.restored'),
      about: tidyName(name),
    })
  return (
    <div className="sect-b">
      {items.map(({ id, name, brand }) => (
        <Row key={id} title={<span className="clamp">{name}</span>} subtitle={brand}>
          <button type="button" className="btn sm" onClick={() => void restore(id, name)}>
            {t('library.restore')}
          </button>
        </Row>
      ))}
    </div>
  )
}
