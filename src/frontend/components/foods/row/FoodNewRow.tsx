import type { ReactElement } from 'react'
import { FoodSign } from '@/frontend/components/foods/picture/FoodSign'
import { UiMenu, UiRowText, UiRowFrame } from '@/frontend/components/ui'
import type { UiMenuItem } from '@/frontend/utils/ui/uiParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodNewRowProps {
  icon: string
  title: string
  onClick?: () => void
  items?: UiMenuItem[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodNewRow({ icon, title, onClick, items = [] }: FoodNewRowProps): ReactElement {
  const frame = <button type="button" />
  const inside = (
    <>
      <FoodSign icon={icon} look="sign" />
      <UiRowText title={title} />
    </>
  )
  return onClick ? (
    <UiRowFrame as={frame} onClick={onClick}>
      {inside}
    </UiRowFrame>
  ) : (
    <UiMenu look="row" as={frame} label={title} items={items}>
      {inside}
    </UiMenu>
  )
}
