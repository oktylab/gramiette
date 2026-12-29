import type { ReactElement, ReactNode } from 'react'
import { Item } from '@/components/settings/Item'
import { Segmented } from '@/components/ui'

interface SegRowProps<T extends string> {
  id: string
  title: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  aside?: ReactNode
}

// A choice of two to four, all in sight, under its name.
export function SegRow<T extends string>({ id, title, value, options, onChange, aside }: SegRowProps<T>): ReactElement {
  return (
    <Item id={id}>
      <div className="you-seg">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <span className="lrow-t">{title}</span>
          {aside && <span className="num text-label-2">{aside}</span>}
        </div>
        <Segmented label={title} value={value} options={options} onChange={onChange} />
      </div>
    </Item>
  )
}
