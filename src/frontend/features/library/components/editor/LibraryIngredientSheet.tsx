import type { ReactElement } from 'react'
import { tryNutrients } from '@/shared/calculations/nutrients/amounts'
import type { Food } from '@/shared/schemas/foods/foods'
import { FoodAmountPart } from '@/frontend/components/foods/amount/FoodAmountPart'
import { FoodWeighedQuestion } from '@/frontend/components/foods/amount/FoodWeighedQuestion'
import { FoodSoldButton } from '@/frontend/components/foods/editor/FoodSoldButton'
import { FoodPic } from '@/frontend/components/foods/picture/FoodPic'
import { UiMenu, UiSheet, UiSheetFoot } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodWeighed } from '@/frontend/hooks/foods/amount/useFoodWeighed'
import { tidyName } from '@/frontend/utils/format/formatFoodName'
import { LibraryTotals } from '@/frontend/features/library/components/recipe/LibraryTotals'
import type { LibraryDraftLine } from '@/frontend/features/library/utils/libraryRecipeDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryIngredientSheetProps {
  line: LibraryDraftLine
  onChange: (line: LibraryDraftLine) => void
  onMade: (food: Food) => void
  onReplace: () => void
  onRemove: () => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryIngredientSheet(props: LibraryIngredientSheetProps): ReactElement {
  const { line, onChange, onMade, onReplace, onRemove, onClose } = props
  const { t } = useApp()
  const { food, amount, unit } = line
  const { id, basis, prepared } = food
  const { weighed, weigh, missing } = useFoodWeighed(basis, prepared, (next) =>
    onChange({ ...line, food: { ...food, prepared: next } }),
  )
  const menu = (
    <UiMenu
      label={t('common.more')}
      items={[
        { label: t('library.replace'), icon: 'swap', onClick: onReplace },
        { label: t('library.remove'), icon: 'trash', danger: true, onClick: onRemove },
      ]}
    />
  )
  const title = (
    <span className="flex min-w-0 items-center gap-12">
      <FoodPic src={food.imageUrl} icon={food.icon} />
      <span className="line-clamp-2">{tidyName(line.name)}</span>
    </span>
  )
  return (
    <UiSheet isOpen onClose={onClose} title={title} action={menu}>
      <div className="grid gap-16">
        {prepared && (
          <FoodWeighedQuestion
            basis={basis}
            value={weighed}
            onChange={weigh}
            typeIn={id && <FoodSoldButton foodId={id} onMade={onMade} />}
          />
        )}
        <FoodAmountPart
          food={{ foodId: id }}
          basis={basis}
          value={{ amount, unit }}
          onChange={(next) => onChange({ ...line, ...next })}
        />
        <LibraryTotals nutrients={(!missing && tryNutrients(basis, { amount, unit })?.nutrients) || {}} flags={{}} />
      </div>
      <UiSheetFoot label={missing ?? t('common.done')} isOff={!!missing} onGo={onClose} />
    </UiSheet>
  )
}
