'use client'
import { type ReactElement, type ReactNode, type ReactPortal, use } from 'react'
import { createPortal } from 'react-dom'
import { SheetSlot } from './SheetSlot'

// Buttons that belong to what a sheet shows, beside the one that closes it. Outside a sheet they stay where they are.
export function SheetActions({ children }: { children: ReactNode }): ReactElement | ReactPortal {
  const slot = use(SheetSlot)
  return slot ? createPortal(children, slot) : <div className="-me-2 -mt-1 flex flex-none">{children}</div>
}
