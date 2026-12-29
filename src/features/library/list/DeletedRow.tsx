'use client'
import { type ReactElement, useState } from 'react'
import { Row, Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { DeletedFoods } from './DeletedFoods'
import { useDeleted } from './useDeleted'

// Only there when a food was deleted: any of them can be taken back.
export function DeletedRow(): ReactElement | null {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const count = useDeleted().data?.items.length ?? 0
  if (!count && !isOpen) return null
  return (
    <>
      <div className="sect-b">
        <Row icon="trash" title={t('library.deleted')} value={count} chevron onClick={() => setOpen(true)} />
      </div>
      <Sheet open={isOpen} onClose={() => setOpen(false)} title={t('library.deleted')}>
        <DeletedFoods />
      </Sheet>
    </>
  )
}
