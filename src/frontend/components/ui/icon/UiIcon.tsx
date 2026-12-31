import type { ReactElement } from 'react'
import { FILL, REGULAR } from '@/frontend/config/look/icons.gen'
import { UI_ICON_LOOK, UI_ICON_LOOKS } from '@/frontend/config/ui/ui'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiIconProps {
  name: string
  isFilled?: boolean | undefined
  look?: keyof typeof UI_ICON_LOOKS
  label?: string | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiIcon({ name, isFilled, look = 'plain', label }: UiIconProps): ReactElement | null {
  if (name.startsWith('/'))
    return <img className={uiLooks(UI_ICON_LOOK, UI_ICON_LOOKS.plain)} src={name} alt={label ?? ''} />
  const wantsFill = isFilled || name === 'starFill'
  const glyph = name === 'starFill' ? 'star' : name
  const shape = (wantsFill && FILL[glyph]) || REGULAR[glyph]
  if (!shape) return null
  const spoken = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }
  return (
    <svg {...spoken} className={uiLooks(UI_ICON_LOOK, UI_ICON_LOOKS[look])} viewBox="0 0 256 256" focusable="false">
      <path d={shape} />
    </svg>
  )
}
