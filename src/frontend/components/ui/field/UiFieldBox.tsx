import type { ReactElement, ReactNode } from 'react'
import {
  UI_FIELD_FLOAT_LOOK,
  UI_FIELD_LOOK,
  UI_FIELD_LOOKS,
  UI_FIELD_NAME_LOOK,
} from '@/frontend/config/ui/uiFieldLooks'
import { useUiPlace } from '@/frontend/hooks/ui/useUiPlace'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiFieldBoxProps {
  name: string
  canFloat?: boolean
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiFieldBox({ name, canFloat, children }: UiFieldBoxProps): ReactElement {
  const place = useUiPlace()
  return (
    <label className={uiLooks(UI_FIELD_LOOK, UI_FIELD_LOOKS[place])}>
      <span className={uiLooks(UI_FIELD_NAME_LOOK, canFloat && UI_FIELD_FLOAT_LOOK)} aria-hidden="true">
        {name}
      </span>
      {children}
    </label>
  )
}
