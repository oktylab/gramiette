import type { ReactElement, ReactNode } from 'react'
import { UiTick } from '@/frontend/components/ui/choice/UiTick'
import { UiRowText } from './UiRowText'
import { UiRowFrame } from './UiRowFrame'
import { UiRowPart } from './UiRowPart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiCheckRowProps {
  sign?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  value?: ReactNode
  isChosen: boolean
  onPick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiCheckRow({ sign, title, subtitle, value, isChosen, onPick }: UiCheckRowProps): ReactElement {
  return (
    <UiRowFrame as={<button type="button" aria-pressed={isChosen} />} onClick={onPick}>
      {sign}
      <UiRowText title={title} subtitle={subtitle} />
      {value && (
        <UiRowPart look="value" as={<span className="tabular-nums" />}>
          {value}
        </UiRowPart>
      )}
      <UiTick isOn={isChosen} />
    </UiRowFrame>
  )
}
