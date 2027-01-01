import { type ReactElement, type ReactNode, useState } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { UiRowFrame } from '@/frontend/components/ui/row/UiRowFrame'
import { UiRowPair } from '@/frontend/components/ui/row/UiRowPair'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UiPanel } from './UiPanel'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiFoldProps {
  title: ReactNode
  value?: ReactNode
  isOpenAtFirst?: boolean
  isInCard?: boolean
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiFold({
  title,
  value = null,
  isOpenAtFirst = false,
  isInCard = false,
  children,
}: UiFoldProps): ReactElement {
  const [isOpen, setIsOpen] = useState(isOpenAtFirst)
  const inside = (
    <>
      <UiRowFrame
        as={
          <button
            type="button"
            className={isInCard ? 'group-not-first/fold:before:hairline' : undefined}
            aria-expanded={isOpen}
          />
        }
        onClick={() => setIsOpen(!isOpen)}
      >
        <UiRowPair title={title} value={value} />
        <span
          className={uiLooks(
            'flex-none text-14 text-label-3 transition-transform duration-med ease-soft',
            isOpen && 'rotate-180',
          )}
        >
          <UiIcon name="chevronDown" />
        </span>
      </UiRowFrame>
      <div
        className="grid transition-[grid-template-rows,visibility] duration-med ease-soft"
        style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', visibility: isOpen ? 'visible' : 'hidden' }}
        inert={!isOpen}
      >
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </>
  )
  return isInCard ? <section className="group/fold">{inside}</section> : <UiPanel as={<section />}>{inside}</UiPanel>
}
