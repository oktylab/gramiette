'use client'
import type { ReactElement } from 'react'
import { Sheet, SheetFoot } from '@/components/ui'
import type { FoodCheck } from '@/contracts/foodUpdates'
import type { NutrientCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'

interface NewValuesProps {
  changes: FoodCheck['changes'] | null
  isBusy: boolean
  onKeepOld: () => void
  onUse: () => void
}

export function NewValues({ changes, isBusy, onKeepOld, onUse }: NewValuesProps): ReactElement {
  const { t, fmt } = useApp()
  const text = (code: NutrientCode, value: number | null): string => (value === null ? '?' : fmt.nutrient(code, value))
  return (
    <Sheet open={!!changes} onClose={onKeepOld} title={t('food.newValues')}>
      <dl className="fnuts sect-b">
        {changes?.map(({ code, before, after }) => (
          <div key={code}>
            <dt>{t(`nutrient.${code}`)}</dt>
            <dd className="num muted">{text(code, before)}</dd>
            <dd className="num fnuts-n">{text(code, after)}</dd>
          </div>
        ))}
      </dl>
      <SheetFoot label={t('food.note.use')} isOff={isBusy} onGo={onUse}>
        <button type="button" className="btn" onClick={onKeepOld}>
          {t('food.keepOld')}
        </button>
      </SheetFoot>
    </Sheet>
  )
}
