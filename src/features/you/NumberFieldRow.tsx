import { type ReactElement, type ReactNode, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { Row } from '@/components/ui'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'

interface NumberFieldRowProps {
  id: string
  title: string
  value: number | null
  min: number
  max: number
  /** the two as the person reads them */
  limits: [min: string, max: string]
  /** may be left empty */
  optional?: boolean
  /** handed over while typing, for a form: rows that appear when the field is left would move its button */
  live?: boolean
  /** a word about the number that is there */
  note?: string | undefined
  onSave: (value: number | null) => void
  field: (value: number | null, type: (value: number | null) => void) => ReactNode
}

// Saves itself when the field is left; outside its limits the old number comes back.
export function NumberFieldRow(props: NumberFieldRowProps): ReactElement {
  const { id, title, value, min, max, limits, optional, live, note, onSave, field } = props
  const { t } = useApp()
  const [typed, setTyped] = useState<{ value: number | null } | null>(null)
  const isOutside = (next: number | null): boolean => next !== null && (next < min || next > max)

  function type(next: number | null): void {
    setTyped({ value: next })
    if (live && !isOutside(next)) onSave(next)
  }

  function leave(): void {
    if (!typed) return
    const next = typed.value
    setTyped(null)
    if (next === value || (next === null && !optional)) return
    if (isOutside(next)) toast(t('you.range.error', { min: limits[0], max: limits[1] }), { bad: true })
    else if (!live) onSave(next)
  }

  return (
    <Item id={id}>
      <Row title={title} subtitle={note}>
        <span
          onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && leave()}
          onKeyDown={(event) => event.key === 'Enter' && event.target instanceof HTMLElement && event.target.blur()}
        >
          {field(typed ? typed.value : value, type)}
        </span>
      </Row>
    </Item>
  )
}
