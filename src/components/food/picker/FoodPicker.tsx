import type { ReactElement } from 'react'
import { foodCount } from '@/components/food/item/item'
import { Sheet, SheetFoot } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { PickerBody, type Picking } from './PickerBody'

interface FoodPickerProps extends Picking {
  open: boolean
  onClose: () => void
}

export function FoodPicker({ open, onClose, ...picking }: FoodPickerProps): ReactElement {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={onClose} title={t(picking.onAdd ? 'food.pickSeveral' : 'food.pickOne')} full>
      <PickerBody key={picking.initialQuery} {...picking} />
      {picking.onAdd && !!picking.chosen?.size && (
        <SheetFoot label={`${t('common.done')}, ${foodCount(picking.chosen.size, t)}`} onGo={onClose} />
      )}
    </Sheet>
  )
}
