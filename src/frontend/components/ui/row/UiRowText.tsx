import type { ReactElement, ReactNode } from 'react'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { UiRowPart } from './UiRowPart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiRowTextProps {
  title: ReactNode
  subtitle?: ReactNode
  isClamped?: boolean
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiRowText({ title, subtitle, isClamped, children }: UiRowTextProps): ReactElement {
  return (
    <span className="flex min-w-(--words-least,0) flex-[1_1_var(--words,auto)] flex-col gap-1">
      <span
        className={uiLooks(
          'text-row/1.3 font-(--title,inherit) tracking-10 in-aria-pressed:font-650',
          isClamped && 'line-clamp-2',
        )}
      >
        {title}
      </span>
      {subtitle && (
        <UiRowPart look="line" as={<span data-subtitle="" />}>
          {subtitle}
        </UiRowPart>
      )}
      {children}
    </span>
  )
}
