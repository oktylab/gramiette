import { createContext } from 'react'

// The place in the head of the sheet around it; null outside of one.
export const SheetSlot = createContext<HTMLElement | null>(null)
