import type { ReactElement, ReactNode } from 'react'
import { UiLater } from '@/frontend/components/ui/wait/UiLater'
import { UiIconButton } from '@/frontend/components/ui/icon/UiIconButton'
import { UI_HEADING_LOOKS } from '@/frontend/config/ui/uiPageLooks'
import { uiDressed, type UiFrame } from '@/frontend/utils/ui/uiDressed'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiHeaderProps {
  title: ReactNode
  sub?: ReactNode
  right?: ReactNode
  back?: { label: string; to: string }
  heading?: UiFrame
  isReady?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiHeader({ title, sub, right, back, heading = <h1 />, isReady }: UiHeaderProps): ReactElement {
  const place = back ? 'back' : 'plain'
  return (
    <header
      className={uiLooks(
        'relative z-7 mt-6 mb-18 flex min-h-48 flex-wrap justify-between',
        back ? 'items-center gap-8' : 'items-start gap-12',
      )}
    >
      {back && (
        <UiIconButton
          as={<button type="button" className="-ms-14" data-back={back.to} />}
          look="open"
          icon="chevronLeft"
          label={back.label}
          onClick={() => goBack(back.to)}
        />
      )}
      <div className="min-w-0 flex-[1_1_min-content]">
        {uiDressed(heading, UI_HEADING_LOOKS[place], isReady ? title : <UiLater>{title}</UiLater>)}
        {sub && <div className="mt-2 text-15 text-label-2 first-letter:uppercase">{sub}</div>}
      </div>
      {right && (
        <div className="ms-auto flex flex-none items-center gap-8 *:last:not-data-value:-me-12">
          {isReady ? right : <UiLater>{right}</UiLater>}
        </div>
      )}
    </header>
  )
}
