import { cloneElement, type ReactElement, type ReactNode } from 'react'
import { UiPageLink } from '@/frontend/components/ui/page/UiPageLink'
import { UI_ROW_LOOK, UI_ROW_LOOKS } from '@/frontend/config/ui/uiRows'
import { useUiPlace } from '@/frontend/hooks/ui/useUiPlace'
import type { UiFrame } from '@/frontend/utils/ui/uiDressed'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import type { UiRowLook } from '@/frontend/utils/ui/uiParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiRowFrameProps {
  look?: UiRowLook | undefined
  as?: UiFrame
  href?: string | undefined
  onClick?: (() => void) | undefined
  hasIcon?: boolean
  canTap?: boolean
  isDanger?: boolean | undefined
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiRowFrame(props: UiRowFrameProps): ReactElement {
  const { look = 'plain', href, onClick, hasIcon, canTap, isDanger, children } = props
  const place = useUiPlace()
  const box = onClick ? <button type="button" /> : <div />
  const frame: UiFrame = props.as ?? (href ? <UiPageLink href={href} /> : box)
  const className = uiLooks(
    UI_ROW_LOOK,
    UI_ROW_LOOKS[place][look],
    hasIcon && 'not-first:[--line-from:calc(var(--spacing-bleed)+38px)]',
    canTap && 'cursor-pointer',
    isDanger ? 'text-danger' : 'text-label',
    frame.props.className,
  )
  const row = { className, 'data-row': '' }
  return cloneElement(frame, onClick ? { ...row, onClick } : row, children)
}
