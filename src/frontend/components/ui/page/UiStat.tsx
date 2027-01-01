import type { ReactElement, ReactNode } from 'react'
import { UiFigure } from './UiFigure'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiStatProps {
  label: ReactNode
  value: ReactNode
  unit?: string
  isMinor?: boolean
  isRough?: boolean
  note?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiStat({ label, value, unit, isMinor, isRough, note }: UiStatProps): ReactElement {
  const figure = (
    <>
      {isRough && <span className="text-label-3">~</span>}
      {value}
    </>
  )
  return (
    <div className="min-w-0">
      <div className="text-14/1.42 text-label-2">{label}</div>
      {isMinor ? (
        <div className="mt-2 font-600 tabular-nums">
          {figure}
          {unit && <small>{unit}</small>}
        </div>
      ) : (
        <UiFigure as={<div className="mt-2" />} unit={unit}>
          {figure}
        </UiFigure>
      )}
      {note && <div className="mt-2 text-14/1.42 text-label-2">{note}</div>}
    </div>
  )
}
