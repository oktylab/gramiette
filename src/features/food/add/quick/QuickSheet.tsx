import type { ReactElement } from 'react'
import type { Where } from '@/components/food'
import { QuickForm } from './QuickForm'

interface QuickSheetProps {
  open: boolean
  onClose: () => void
  at: Where
  /** what was searched for */
  name: string
}

export function QuickSheet({ open, onClose, at, name }: QuickSheetProps): ReactElement | null {
  return open ? <QuickForm key={name} at={at} onClose={onClose} firstName={name} /> : null
}
