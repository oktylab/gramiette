import type { ReactElement, ReactNode } from 'react'
import { UI_HEAD_LOOK, UI_SECTION_LOOKS } from '@/frontend/config/ui/ui'
import { UiPlaceContext } from '@/frontend/hooks/ui/useUiPlace'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UiPanel } from './UiPanel'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSectionProps {
  title?: ReactNode
  action?: ReactNode
  look?: keyof typeof UI_SECTION_LOOKS
  isBare?: boolean
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSection({ title, action, look = 'plain', isBare, children }: UiSectionProps): ReactElement {
  const hasHead = !!title || !!action
  const isTable = look === 'table'
  return (
    <UiPlaceContext value={isTable ? 'table' : 'plain'}>
      <section className={uiLooks('min-w-0', UI_SECTION_LOOKS[look])}>
        {hasHead && (
          <div className={uiLooks(UI_HEAD_LOOK, 'gap-8', isTable ? 'flex-wrap pb-10' : 'pb-6')}>
            <span className="min-w-0">{title}</span>
            {action}
          </div>
        )}
        {isBare ? children : <UiPanel>{children}</UiPanel>}
      </section>
    </UiPlaceContext>
  )
}
