'use client'
import { type ReactElement, useState } from 'react'
import { missingWords, type Weighed, WeighedQuestion } from '@/components/food'
import { AmountStepper, Chips, Menu, Sheet, SheetFoot } from '@/components/ui'
import type { Food } from '@/contracts/foods'
import { TypeInSold } from '@/features/food'
import { nutrientsOf } from '@/features/library/nutrientsOf'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import { unitOptions } from '@/page/format/unitOptions'
import { convertAmount } from '@/rules/foods/convertAmount'
import { stepFor } from '@/rules/foods/stepFor'
import type { DraftFood, DraftLine } from './recipeDraft'

interface IngredientSheetProps {
  line: DraftLine
  food: DraftFood
  onChange: (line: DraftLine) => void
  /** the powder, typed in, in the place of the drink */
  onMade: (food: Food) => void
  onReplace: () => void
  onRemove: () => void
  onClose: () => void
}

// Every change shows in the recipe at once.
export function IngredientSheet(props: IngredientSheetProps): ReactElement {
  const { line, food, onChange, onMade, onReplace, onRemove, onClose } = props
  const { t, fmt, user } = useApp()
  const imperial = user.unitSystem === 'imperial'
  const { amount, unit } = line
  const { id, basis, prepared } = food
  const [weighed, setWeighed] = useState<Weighed>(prepared === 'taken' ? 'prepared' : null)
  const missing = prepared ? missingWords(weighed, basis, t) : null
  const energy = missing ? undefined : nutrientsOf(basis, amount, unit)?.energy

  function weigh(next: Weighed): void {
    setWeighed(next)
    onChange({ ...line, food: { ...food, prepared: next === 'prepared' ? 'taken' : 'asks' } })
  }
  const menu = (
    <Menu
      label={t('library.more')}
      items={[
        { label: t('library.replace'), icon: 'swap', onClick: onReplace },
        { label: t('library.remove'), icon: 'trash', danger: true, onClick: onRemove },
      ]}
    />
  )
  return (
    <Sheet open onClose={onClose} title={<span className="clamp">{tidyName(line.name)}</span>} action={menu}>
      <div className="grid gap-4">
        {prepared && (
          <WeighedQuestion
            basis={basis}
            value={weighed}
            onChange={weigh}
            typeIn={<TypeInSold foodId={id} onMade={onMade} />}
          />
        )}
        <AmountStepper
          value={amount}
          onChange={(next) => onChange({ ...line, amount: next })}
          step={stepFor(unit)}
          ariaLabel={t('library.amount')}
        />
        <Chips
          label={t('library.unit')}
          value={unit}
          onChange={(next) =>
            onChange({
              ...line,
              unit: next,
              amount: convertAmount(basis, { amount, from: unit, to: next, imperial }),
            })
          }
          options={unitOptions(basis, t, imperial)}
        />
        <div className="fig text-center">
          {energy === undefined ? '?' : fmt.energyNum(energy)}
          <small>{fmt.energyUnit}</small>
        </div>
      </div>
      <SheetFoot label={missing ?? t('common.done')} isOff={!!missing} onGo={onClose} />
    </Sheet>
  )
}
