import type { ReactElement, ReactNode } from 'react'
import { Item } from './Item'
import { Segmented } from '@/components/ui'

interface SegRowProps<T extends string> {
  id: string
  title: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  /** a tap on the one that is lit counts too */
  canRepeat?: boolean
  aside?: ReactNode
}

// A choice of two to four, all in sight, under its name.
export function SegRow<T extends string>({
  id,
  title,
  value,
  options,
  onChange,
  canRepeat,
  aside,
}: SegRowProps<T>): ReactElement {
  return (
    <Item id={id}>
      <div className="seg-row">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <span className="lrow-t">{title}</span>
          {aside && <span className="num text-label-2">{aside}</span>}
        </div>
        <div className="seg-fit">
          <Segmented {...{ value, options, onChange, canRepeat }} label={title} />
        </div>
      </div>
    </Item>
  )
}
