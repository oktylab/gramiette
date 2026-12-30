import type { ReactElement } from 'react'
import { SourceMark } from '@/components/food/row/SourceMark'
import { Item, Row, Switch } from '@/components/ui'
import type { SourceInfo } from '@/config/foodSources'
import { useApp } from '@/page/app/useApp'

interface SourceRowProps {
  source: SourceInfo
  checked: boolean
  onChange: (on: boolean) => void
}

export function SourceRow({ source, checked, onChange }: SourceRowProps): ReactElement {
  const { user } = useApp()
  const { id, country, name } = source
  const place = country && new Intl.DisplayNames([user.locale], { type: 'region' }).of(country)
  const title = place ?? name
  return (
    <Item id={id}>
      <Row
        title={
          <>
            <SourceMark source={id} />
            {title}
          </>
        }
      >
        <Switch checked={checked} onChange={onChange} label={title} />
      </Row>
    </Item>
  )
}
