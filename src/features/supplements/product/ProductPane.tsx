'use client'
import type { ReactElement } from 'react'
import { localISO } from '@/page/format/days'
import { LoadedProduct } from './LoadedProduct'

interface ProductPaneProps {
  id: string
  onGone: () => void
}

// Beside the list it was chosen from.
export function ProductPane({ id, onGone }: ProductPaneProps): ReactElement {
  return <LoadedProduct id={id} date={localISO()} isPane onGone={onGone} />
}
