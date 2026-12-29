import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, TimePill } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { ENDS } from './SpanRows.const'

interface Span {
  from: string
  to: string
}

interface SpanRowsProps {
  name: string
  span: Span
  onChange: (change: Partial<Span>) => void
}

export function SpanRows({ name, span, onChange }: SpanRowsProps): ReactElement {
  const { t } = useApp()
  return (
    <>
      {ENDS.map((end) => (
        <Item key={end}>
          <Row title={<span className="text-label-2">{t(`you.remind.${end}`)}</span>}>
            <TimePill
              value={span[end]}
              label={`${name}, ${t(`you.remind.${end}`)}`}
              onChange={(time) => onChange({ [end]: time })}
            />
          </Row>
        </Item>
      ))}
    </>
  )
}
