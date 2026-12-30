import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, Switch } from '@/components/ui'
import { changeDisplay, display } from '@/page/app/look/display'
import { useApp } from '@/page/app/useApp'
import { useStoredValue } from '@/page/storage/useStoredValue'

export function MotionRow(): ReactElement {
  const { t } = useApp()
  const { motion } = useStoredValue(display)
  return (
    <Item id="motion">
      <Row title={t('you.motion')}>
        <Switch
          checked={motion === 'less'}
          label={t('you.motion')}
          onChange={(isLess) => changeDisplay({ motion: isLess ? 'less' : 'system' })}
        />
      </Row>
    </Item>
  )
}
