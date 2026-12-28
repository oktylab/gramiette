'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { Finder } from './Finder'

interface FindSheetProps {
  open: boolean
  onClose: () => void
  onPick: (supplementId: string) => void
}

export function FindSheet({ open, onClose, onPick }: FindSheetProps): ReactElement {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={onClose} title={t('supplements.find')} full>
      <Finder onPick={onPick} />
    </Sheet>
  )
}
