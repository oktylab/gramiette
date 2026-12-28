'use client'
import { type ReactElement, useState } from 'react'
import { Sheet, SheetFoot, Stepper } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'

interface OwnTargetSheetProps {
  item: NutrientItem
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A number from a doctor or a dietitian, or back to the reference.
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
    <button type="button" className="btn plain xs -me-[12px]" onClick={() => void save(null)}>
      {t('progress.own.reset')}
    </button>
  )
  return (
    <Sheet open onClose={onClose} title={t(`nutrient.${item.code}`)} action={reset}>
      <Stepper
        value={value}
        onChange={setValue}
        step={stepFor(item.standard)}
        unit={item.unit}
        ariaLabel={t('progress.own')}
      />
      <SheetFoot label={t('common.save')} isOff={!value} onGo={() => save(value)} />
    </Sheet>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stepFor(standard: number): number {
  if (standard >= 500) return 50
  if (standard >= 50) return 5
  return standard >= 10 ? 1 : 0.1
}
