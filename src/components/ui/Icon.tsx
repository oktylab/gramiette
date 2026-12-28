// Origin: Phosphor, MIT. The shapes of all icons.
import type { ReactElement } from 'react'
import { FILL, REGULAR } from './icons.gen'

const OUTLINED = new Map<string, string>(Object.entries(REGULAR))
const FILLED = new Map<string, string>(Object.entries(FILL))

interface IconProps {
  name: string
  fill?: boolean
  className?: string
  label?: string
}

export function Icon({ name, fill, className = '', label }: IconProps): ReactElement | null {
  const wantsFill = fill || name === 'starFill'
  const glyph = name === 'starFill' ? 'star' : name
  const shape = (wantsFill && FILLED.get(glyph)) || OUTLINED.get(glyph)
  if (!shape) return null
  const spoken = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }
  return (
    <svg {...spoken} className={`icn ${className}`} viewBox="0 0 256 256" focusable="false">
      <path d={shape} />
    </svg>
  )
}
