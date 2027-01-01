import type { ReactElement, ReactNode } from 'react'
import { UiSwitch } from '@/frontend/components/ui/choice/UiSwitch'
import { UiRowBox } from './UiRowBox'
import { UiRow } from './UiRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSwitchRowProps {
  id?: string | undefined
  icon?: string
  title: string
  subtitle?: ReactNode
  isOn: boolean
  onChange: (isOn: boolean) => void
  isOff?: boolean
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSwitchRow({
  id,
  icon,
  title,
  subtitle,
  isOn,
  onChange,
  isOff,
  children,
}: UiSwitchRowProps): ReactElement {
  return (
    <UiRowBox id={id}>
      <UiRow look={children ? 'field' : 'plain'} icon={icon} title={title} subtitle={subtitle}>
        {children}
        <UiSwitch isOn={isOn} onChange={onChange} label={title} isOff={isOff} />
      </UiRow>
    </UiRowBox>
  )
}
