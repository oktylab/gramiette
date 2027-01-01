import { ownTargetStep } from '@/frontend/features/progress/utils/nutrients/progressNutrientWords'
import { type ReactElement, useState } from 'react'
import { UiAmountStepper, UiSheet, UiSheetFoot, UiButton } from '@/frontend/components/ui'
import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressOwnTargetSheetProps {
  item: NutrientItem
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressOwnTargetSheet({ item, onClose }: ProgressOwnTargetSheetProps): ReactElement {
  const { t, user } = useApp()
  const { mutate: change } = useProfileChange()
  const [value, setValue] = useState<number | null>(item.reference)

  function save(own: number | null): void {
    const { [item.code]: _, ...others } = user.settings.nutrientRefs
    const nutrientRefs = own ? { ...others, [item.code]: own } : others
    change({ settings: { nutrientRefs } }, { onSuccess: onClose })
  }

  const reset = item.own && (
    <UiButton size="small" onClick={() => save(null)}>
      {t('progress.own.reset')}
    </UiButton>
  )
  return (
    <UiSheet isOpen onClose={onClose} title={t(`nutrient.${item.code}`)} action={reset}>
      <UiAmountStepper
        value={value}
        onChange={setValue}
        step={ownTargetStep(item.standard)}
        unit={item.unit}
        ariaLabel={t('progress.own')}
      />
      <UiSheetFoot label={t('common.save')} isOff={!value} onGo={() => save(value)} />
    </UiSheet>
  )
}
