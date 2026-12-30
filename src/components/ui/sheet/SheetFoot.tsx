import type { ReactElement, ReactNode } from 'react'

interface SheetFootProps {
  label: ReactNode
  isOff?: boolean
  onGo: () => unknown
  children?: ReactNode
}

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
