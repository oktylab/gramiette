import type { ReactElement, ReactNode } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { UI_ANSWER_LOOK, UI_ANSWER_LOOKS } from '@/frontend/config/ui/uiPageLooks'
import { uiDressed, type UiFrame } from '@/frontend/utils/ui/uiDressed'
import { UiPageLink } from './UiPageLink'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiAnswerProps {
  title?: string
  text?: string | null
  line?: string | null
  href?: string | undefined
  look?: keyof typeof UI_ANSWER_LOOKS
  as?: UiFrame
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiAnswer({
  title,
  text,
  line,
  href,
  look = href ? 'link' : 'plain',
  as,
  children,
}: UiAnswerProps): ReactElement {
  const frame = as ?? (href ? <UiPageLink href={href} /> : <section />)
  return uiDressed(
    frame,
    uiLooks(UI_ANSWER_LOOK, UI_ANSWER_LOOKS[look]),
    <>
      {title && <h2 className="text-28 leading-[1.14] font-750 tracking-[-0.034em]">{title}</h2>}
      {text && <p className="mt-6 text-label-2">{text}</p>}
      {line && <p className="mt-6 text-18 font-650 tabular-nums">{line}</p>}
      {title && children ? <div className="mt-18">{children}</div> : children}
      {href && <UiIcon name="chevronRight" look="goes" />}
    </>,
  )
}
