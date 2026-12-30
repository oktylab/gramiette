'use client'
import type { ReactElement } from 'react'
import { OVER } from '@/config/settings/overview'
import { clamp } from '@/domain/numbers'

interface BarProps {
  value: number
  max: number | null | undefined
  color?: string
  label?: string
  size?: 'thin' | 'big'
}

export function Bar({ value, max, color, label, size }: BarProps): ReactElement {
  const goal = max ?? undefined
  const share = goal && goal > 0 ? value / goal : 0
  const progress = {
    role: 'progressbar',
    'aria-valuemin': 0,
    'aria-valuemax': goal,
    'aria-valuenow': Math.round(value),
  }
  const fill = { '--v': clamp(share, 0, 1), ...(color && { '--fill': color }) }
  return (
    <div className={size ? `bar ${size}` : 'bar'} aria-label={label} {...progress}>
      {share > 0 && <i style={fill} />}
      {share > OVER && <b style={{ '--at': 1 / share }} />}
    </div>
  )
}
