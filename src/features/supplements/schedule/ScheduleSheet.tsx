'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { ScheduleForm, type ScheduleFormProps } from './ScheduleForm'

interface ScheduleSheetProps extends Omit<ScheduleFormProps, 'onDone'> {
  open: boolean
  onClose: () => void
}

// How much, when and on which days, saved together.
export function ScheduleSheet({ open, onClose, ...form }: ScheduleSheetProps): ReactElement {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={onClose} title={t('supplements.schedule')}>
      <ScheduleForm {...form} onDone={onClose} />
    </Sheet>
  )
}
