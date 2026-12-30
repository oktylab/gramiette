'use client'
import { type ReactElement, useState } from 'react'
import { AmountStepper, Sheet, SheetFoot } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'

interface OwnTargetSheetProps {
  item: NutrientItem
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function OwnTargetSheet({ item, onClose }: OwnTargetSheetProps): ReactElement {
  const { t, user } = useApp()
  const saveUser = usePrefs()
  const [value, setValue] = useState<number | null>(item.reference)

  async function save(own: number | null): Promise<void> {
    const { [item.code]: _, ...others } = user.settings.nutrientRefs
    const nutrientRefs = own ? { ...others, [item.code]: own } : others
    if (await saveUser({ settings: { nutrientRefs } })) onClose()
  }

  const reset = item.own && (
    <button type="button" className="btn sm" onClick={() => void save(null)}>
      {t('progress.own.reset')}
    </button>
  )
  return (
    <Sheet open onClose={onClose} title={t(`nutrient.${item.code}`)} action={reset}>
      <AmountStepper
        value={value}
        onChange={setValue}
        step={targetStep(item.standard)}
        unit={item.unit}
        ariaLabel={t('progress.own')}
      />
      <SheetFoot label={t('common.save')} isOff={!value} onGo={() => save(value)} />
    </Sheet>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function targetStep(standard: number): number {
  if (standard >= 500) return 50
  if (standard >= 50) return 5
  return standard >= 10 ? 1 : 0.1
}
