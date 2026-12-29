'use client'
import type { ReactElement } from 'react'
import { AmountStepper, Chips, Info, Menu, Sheet, SheetFoot } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import type { Compound } from '@/contracts/supplements'
import { useApp } from '@/page/app/useApp'
import { amountUnits, amountUnitWord } from './amountUnits'
import type { LabelRow } from './label'
import { MeaningRows } from './MeaningRows'
import { nutrientIn } from './nutrientIn'
import { renamed } from './renamed'

const LARGE_UNITS = ['g', 'kcal']

interface LabelRowSheetProps {
  row: LabelRow
  compounds: Compound[]
  onChange: (row: LabelRow) => void
  onRemove: () => void
  onClose: () => void
}

// One line of the label: its name, its amount, and what that amount weighs.
export function LabelRowSheet({ row, compounds, onChange, onRemove, onClose }: LabelRowSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const { name, amount, unit } = row
  const inside = nutrientIn(row, compounds)
  const actions = (
    <div className="flex items-center">
      <Info title={t('supplements.amountIs')}>{t('supplements.amountIs.info')}</Info>
      <Menu
        label={t('supplements.more')}
        items={[{ label: t('supplements.removeRow'), icon: 'trash', danger: true, onClick: onRemove }]}
      />
    </div>
  )
  return (
    <Sheet open onClose={onClose} title={t('supplements.ingredient')} action={actions}>
      <div className="grid gap-4">
        <input
          className="field"
          autoFocus={!name}
          maxLength={LETTERS.ingredient}
          value={name}
          onChange={({ target }) => onChange(renamed(row, target.value, compounds, t))}
          placeholder={t('supplements.ingredientName')}
          aria-label={t('supplements.ingredientName')}
        />
        <AmountStepper
          value={amount}
          onChange={(typed) => onChange({ ...row, amount: typed })}
          step={LARGE_UNITS.includes(unit) ? 1 : 10}
          ariaLabel={t('supplements.amount')}
        />
        <Chips
          wrap
          label={t('supplements.unit')}
          value={unit}
          onChange={(chosen) => onChange({ ...row, unit: chosen })}
          options={amountUnits(row).map((value) => ({ value, label: amountUnitWord(value, t) }))}
        />
        <MeaningRows row={row} compounds={compounds} onChange={onChange} />
        {inside && (
          <p className="small muted text-center">
            {t('supplements.gives', {
              amount: `${fmt.num(inside.amount, 1)} ${inside.unit}`,
              nutrient: t(`nutrient.${inside.nutrient}`).toLowerCase(),
            })}
          </p>
        )}
      </div>
      <SheetFoot label={t('common.done')} isOff={!name.trim()} onGo={onClose} />
    </Sheet>
  )
}
