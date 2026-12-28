import type { ReactElement, ReactNode } from 'react'

interface SheetFootProps {
  label: ReactNode
  isOff?: boolean
  onGo: () => unknown
  /** what else can be done, before it */
  children?: ReactNode
}

// What a sheet ends with, in reach while its content scrolls.
export function SheetFoot({ label, isOff, onGo, children }: SheetFootProps): ReactElement {
  return (
    <div className="sheet-foot">
      {children}
      <button type="button" className="btn primary" disabled={isOff} onClick={() => void onGo()}>
        {label}
      </button>
    </div>
  )
}
