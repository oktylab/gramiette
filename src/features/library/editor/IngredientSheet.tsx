'use client'
import { type ReactElement, useState } from 'react'
import { FoodPic } from '@/components/food/picture/FoodPic'
import { missingWords, type Weighed } from '@/components/food/amount/weighed'
import { WeighedQuestion } from '@/components/food/amount/WeighedQuestion'
import { Menu, Sheet, SheetFoot } from '@/components/ui'
import type { Food } from '@/contracts/foods'
import { AmountPart } from '@/components/food/amount/AmountPart'
import { TypeInSold } from '@/components/food/editor/TypeInSold'
import { tryNutrients } from '@/rules/nutrients/amounts'
import { Totals } from '@/features/library/recipe/Totals'
import { useApp } from '@/page/app/useApp'
import { tidyName } from '@/page/format/foodName'
import type { DraftLine } from './recipeDraft'

interface IngredientSheetProps {
  line: DraftLine
  onChange: (line: DraftLine) => void
  onMade: (food: Food) => void
  onReplace: () => void
  onRemove: () => void
  onClose: () => void
}

export function IngredientSheet(props: IngredientSheetProps): ReactElement {
  const { line, onChange, onMade, onReplace, onRemove, onClose } = props
  const { t } = useApp()
  const { food, amount, unit } = line
  const { id, basis, prepared } = food
  const [weighed, setWeighed] = useState<Weighed>(prepared === 'taken' ? 'prepared' : null)
  const missing = prepared ? missingWords(weighed, basis, t) : null

  function weigh(next: Weighed): void {
    setWeighed(next)
    onChange({ ...line, food: { ...food, prepared: next === 'prepared' ? 'taken' : 'asks' } })
  }
  const menu = (
    <Menu
      label={t('common.more')}
      items={[
        { label: t('library.replace'), icon: 'swap', onClick: onReplace },
        { label: t('library.remove'), icon: 'trash', danger: true, onClick: onRemove },
      ]}
    />
  )
  const title = (
    <span className="flex min-w-0 items-center gap-3">
      <FoodPic src={food.imageUrl} icon={food.icon} />
      <span className="clamp">{tidyName(line.name)}</span>
    </span>
  )
  return (
    <Sheet open onClose={onClose} title={title} action={menu}>
      <div className="grid gap-4">
        {prepared && (
          <WeighedQuestion
            basis={basis}
            value={weighed}
            onChange={weigh}
            typeIn={id && <TypeInSold foodId={id} onMade={onMade} />}
          />
        )}
        <AmountPart
          food={{ foodId: id }}
          basis={basis}
          value={{ amount, unit }}
          onChange={(next) => onChange({ ...line, ...next })}
        />
        <Totals nutrients={(!missing && tryNutrients(basis, { amount, unit })?.nutrients) || {}} flags={{}} />
      </div>
      <SheetFoot label={missing ?? t('common.done')} isOff={!!missing} onGo={onClose} />
    </Sheet>
  )
}
