'use client'
import type { ReactElement } from 'react'
import { Empty, ErrorBox, Row } from '@/components/ui'
import { foods } from '@/contracts/foods'
import { useChange } from '@/page/api/useChange'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { useDeleted } from './useDeleted'

export function DeletedFoods(): ReactElement | null {
  const { t } = useApp()
  const change = useChange()
  const { data, error, reload } = useDeleted()
  if (!data) return error && <ErrorBox error={error} onRetry={() => void reload()} t={t} />
  if (!data.items.length) return <Empty icon="trash" title={t('library.noDeleted')} />

  const restore = (id: string, name: string): Promise<boolean> =>
    change({
      changed: foods,
      work: () => ask(foods.restore, { params: { id } }),
      done: t('library.restored'),
      about: tidyName(name),
    })
  return (
    <div className="sect-b">
      {data.items.map(({ id, name, brand }) => (
        <Row key={id} title={<span className="clamp">{name}</span>} subtitle={brand}>
          <button type="button" className="btn xs" onClick={() => void restore(id, name)}>
            {t('library.restore')}
          </button>
        </Row>
      ))}
    </div>
  )
}
