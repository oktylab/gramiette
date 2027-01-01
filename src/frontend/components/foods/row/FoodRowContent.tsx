import type { ReactElement, ReactNode } from 'react'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { FoodPic } from '@/frontend/components/foods/picture/FoodPic'
import { NutrientLeastText } from '@/frontend/components/nutrients/NutrientLeastText'
import { UiRowText, UiRowPart } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodEnergy } from '@/frontend/schemas/foods/foodRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodRowContentProps {
  name: string
  icon: FoodIcon
  pic?: string | null | undefined
  sub?: ReactNode
  note?: string | undefined
  energy?: FoodEnergy
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodRowContent(props: FoodRowContentProps): ReactElement {
  const { name, icon, pic = null, sub, note, energy: { kcal, isLeast, isAbout } = {} } = props
  const { t, fmt } = useApp()
  const reason = note ?? (kcal === undefined ? t('library.noEnergy') : null)
  return (
    <>
      <FoodPic key={pic} src={pic} icon={icon} />
      <UiRowText isClamped title={name}>
        {sub && (
          <UiRowPart look="line" as={<span className="line-clamp-1 wrap-anywhere" />}>
            {sub}
          </UiRowPart>
        )}
        {reason && <UiRowPart look="line">{reason}</UiRowPart>}
      </UiRowText>
      <span className="flex-none text-end whitespace-nowrap tabular-nums">
        {isAbout && kcal !== undefined && <span className="text-label-3">~</span>}
        {kcal === undefined ? (
          <span className="text-label-3">?</span>
        ) : (
          <NutrientLeastText text={fmt.energyNum(kcal)} isLeast={isLeast} />
        )}
      </span>
    </>
  )
}
