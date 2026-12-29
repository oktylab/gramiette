import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { CorrectForm, type CorrectFormProps } from './CorrectForm'

export function CorrectSheet({ open, item, onClose }: CorrectFormProps & { open: boolean }): ReactElement {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={onClose} title={t('act.correct')}>
      <CorrectForm item={item} onClose={onClose} />
    </Sheet>
  )
}
