import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { UiLater } from '@/frontend/components/ui/wait/UiLater'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { UiRowWords } from '@/frontend/utils/ui/uiParts'
import { UiRowPair } from './UiRowPair'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiRowContentProps extends UiRowWords {
  isDanger?: boolean | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiRowContent(props: UiRowContentProps): ReactElement {
  const { icon, title, subtitle, value = null, hasChevron, isDanger, children } = props
  return (
    <>
      {icon && (
        <span className={uiLooks('flex w-24 flex-none justify-center text-24', !isDanger && 'text-label-2')}>
          <UiIcon name={icon} />
        </span>
      )}
      <UiRowPair title={title} subtitle={subtitle} value={value === null ? null : <UiLater>{value}</UiLater>} />
      {children}
      {hasChevron && (
        <span className="-me-4 flex-none text-14 text-label-3">
          <UiIcon name="chevronRight" />
        </span>
      )}
    </>
  )
}
