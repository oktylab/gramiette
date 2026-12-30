import type { ReactElement } from 'react'
import type { Where } from '@/components/food/log/entry'
import { QuickForm } from './QuickForm'

interface QuickSheetProps {
  open: boolean
  onClose: () => void
  at: Where
  name: string
}

export function QuickSheet({ open, onClose, at, name }: QuickSheetProps): ReactElement | null {
  return open ? <QuickForm key={name} at={at} onClose={onClose} firstName={name} /> : null
}
