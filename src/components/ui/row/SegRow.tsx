import type { ReactElement, ReactNode } from 'react'
import { Segmented } from '@/components/ui/choice/Segmented'
import { Item } from './Item'

interface SegRowProps<T extends string> {
  id: string
  title: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  canRepeat?: boolean
  aside?: ReactNode
}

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
