import type { ReactElement } from 'react'
import type { UI_VALUE_LOOKS } from '@/frontend/config/ui/uiFieldLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { UiTimeSheet } from './UiTimeSheet'
import { UiSheetPill } from './UiSheetPill'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiTimePillProps {
  look?: keyof typeof UI_VALUE_LOOKS
  value: string
  onChange: (time: string) => void
  label: string
  between?: { from: number; to: number }
  none?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiTimePill({ look, none = '', ...asked }: UiTimePillProps): ReactElement {
  const { fmt } = useApp()
  return (
    <UiSheetPill
      look={look}
      label={asked.label}
      shown={asked.value ? fmt.clock(asked.value) : none}
      sheet={(close) => <UiTimeSheet {...asked} onClose={close} />}
    />
  )
}
