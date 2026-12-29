import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { PoolForm, type PoolFormProps } from './PoolForm'

export function PoolSheet({ open, onClose, ...form }: PoolFormProps & { open: boolean }): ReactElement {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={onClose} title={t('act.pool.long')}>
      <PoolForm {...form} onClose={onClose} />
    </Sheet>
  )
}
