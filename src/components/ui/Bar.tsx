'use client'
import type { ReactElement } from 'react'
import { clamp } from '@/domain/numbers'

// Closer to the goal than this, the gap that shows where it was would only be a crack at the end.
const OVER = 1.02

interface BarProps {
  value: number
  max: number | null | undefined
  /** only for protein, carbohydrate and fat */
  color?: string
  label?: string
  size?: 'thin' | 'big'
}

// How much of a goal is reached; past the goal, a gap stands where it was.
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
