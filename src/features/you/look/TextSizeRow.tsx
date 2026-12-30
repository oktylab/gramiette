import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { SelectRow } from '@/components/ui'
import { changeDisplay, display } from '@/page/app/look/display'
import { followsSystemText, TEXT_ORDER, textScaleFor } from '@/page/app/look/textSize'
import { useApp } from '@/page/app/useApp'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { USUAL_PX } from './TextSizeRow.const'

// Every size is written in itself.
export function TextSizeRow(): ReactElement {
  const { t } = useApp()
  const { text } = useStoredValue(display)
  const usual = followsSystemText() ? 'phone' : 'default'
  return (
    <Item id="text">
      <SelectRow
        title={t('you.text')}
        value={text}
        options={TEXT_ORDER.map((value) => ({
          value,
          label: t(`you.text.${value === 'default' ? usual : value}`),
          px: USUAL_PX * textScaleFor(value),
        }))}
        onChange={(chosen) => changeDisplay({ text: chosen })}
      />
    </Item>
  )
}
