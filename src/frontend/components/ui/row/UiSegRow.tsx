import type { ReactElement, ReactNode } from 'react'
import { UiChoice } from '@/frontend/components/ui/choice/UiChoice'
import type { UiOption } from '@/frontend/utils/ui/uiParts'
import { UiRowBox } from './UiRowBox'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSegRowProps {
  id: string
  title: string
  options: UiOption[]
  canRepeat?: boolean
  aside?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSegRow({ id, title, options, canRepeat, aside }: UiSegRowProps): ReactElement {
  return (
    <UiRowBox id={id}>
      <div className="relative grid gap-10 px-bleed pt-12 pb-14 group-not-first/item:before:hairline">
        <div className="flex flex-wrap items-center justify-between gap-x-12">
          <span className="text-row/1.3 tracking-10">{title}</span>
          {aside && <span className="text-label-2 tabular-nums">{aside}</span>}
        </div>
        <div className="@container">
          <UiChoice options={options} canRepeat={canRepeat} label={title} />
        </div>
      </div>
    </UiRowBox>
  )
}
