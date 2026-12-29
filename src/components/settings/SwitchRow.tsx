import type { ReactElement, ReactNode } from 'react'
import { Row, Switch } from '@/components/ui'
import { Item } from './Item'

interface SwitchRowProps {
  id?: string | undefined
  icon?: string | undefined
  title: string
  subtitle?: ReactNode
  checked: boolean
  onChange: (isOn: boolean) => void
  disabled?: boolean | undefined
  /** stands before the switch: a time, an Info */
  children?: ReactNode
}

// Something that is on or off.
export function SwitchRow({
  id,
  icon,
  title,
  subtitle,
  checked,
  onChange,
  disabled,
  children,
}: SwitchRowProps): ReactElement {
  return (
    <Item id={id}>
      <Row icon={icon} title={title} subtitle={subtitle}>
        {children}
        <Switch checked={checked} onChange={onChange} label={title} disabled={disabled} />
      </Row>
    </Item>
  )
}
