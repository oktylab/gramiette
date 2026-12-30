'use client'
import { createPortal } from 'react-dom'
import { type ReactElement, type ReactNode, type ReactPortal, use } from 'react'
import { SheetSlot } from './useOpenSheet'

export function SheetActions({ children }: { children: ReactNode }): ReactElement | ReactPortal {
  const slot = use(SheetSlot)
  return slot ? createPortal(children, slot) : <div className="-me-2 -mt-1 flex flex-none">{children}</div>
}
