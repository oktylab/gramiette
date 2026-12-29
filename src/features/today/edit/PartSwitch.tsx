import type { ReactElement } from 'react'
import { Switch } from '@/components/ui'
import type { TodayPart } from '@/config/todayLayout'
import { useApp } from '@/page/app/useApp'

interface PartSwitchProps {
  id: TodayPart
  hidden: TodayPart[]
  onToggle: (id: TodayPart) => void
}

export function PartSwitch({ id, hidden, onToggle }: PartSwitchProps): ReactElement {
  const { t } = useApp()
  return <Switch checked={!hidden.includes(id)} label={t(`today.edit.${id}`)} onChange={() => onToggle(id)} />
}
