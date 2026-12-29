import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { RenameForm, type RenameFormProps } from './RenameForm'

export function RenameSheet({ open, item, onClose }: RenameFormProps & { open: boolean }): ReactElement {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={onClose} title={t('act.rename')}>
      <RenameForm item={item} onClose={onClose} />
    </Sheet>
  )
}
