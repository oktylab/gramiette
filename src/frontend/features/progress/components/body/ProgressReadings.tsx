import type { ReactElement } from 'react'
import { UiIconButton, UiRowText, UiSwipeRow, UiRowFrame, UiRowPart } from '@/frontend/components/ui'
import type { Reading } from '@/shared/schemas/body/readings'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useProgressRemoveReading } from '@/frontend/features/progress/hooks/useProgressRemoveReading'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressReadingsProps {
  items: Reading[]
  dayText: (date: string) => string
  valueText: (value: number) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressReadings({ items, dayText, valueText }: ProgressReadingsProps): ReactElement[] {
  const { t, fmt } = useApp()
  const remove = useProgressRemoveReading(valueText)
  return [...items].reverse().map((item) => {
    const value = valueText(item.value)
    const onDelete = (): void => remove(item)
    return (
      <UiSwipeRow key={item.id} end={{ icon: 'trash', label: t('common.delete'), run: onDelete, isRemoval: true }}>
        <UiRowFrame>
          <UiRowText title={dayText(item.date)} subtitle={item.sourceApp} />
          <UiRowPart look="value">{value}</UiRowPart>
          <UiIconButton icon="trash" label={`${t('common.delete')}, ${fmt.date(item.date)}`} onClick={onDelete} />
        </UiRowFrame>
      </UiSwipeRow>
    )
  })
}
