import type { ReactElement, ReactNode } from 'react'
import { Switch } from '@/components/ui/choice/Switch'
import { Item } from './Item'
import { Row } from './Row'

interface SwitchRowProps {
  id?: string | undefined
  icon?: string | undefined
  title: string
  subtitle?: ReactNode
  checked: boolean
  onChange: (isOn: boolean) => void
  disabled?: boolean | undefined
  children?: ReactNode
}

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
