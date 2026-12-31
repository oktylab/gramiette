import type { ReactElement } from 'react'
import { sourceOf } from '@/shared/calculations/foods/foodSources'
import type { Food } from '@/shared/schemas/foods/foods'
import { UiFlag, UiIcon } from '@/frontend/components/ui'
import { FOOD_SOURCE_SIGNS } from '@/frontend/config/foods/food'
import { useApp } from '@/frontend/hooks/app/useApp'
import { countryOf } from '@/frontend/utils/foods/foodBarcodeCountry'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodSourceMarkProps {
  source: string
  food?: Partial<Pick<Food, 'countries' | 'barcode'>> | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodSourceMark({
  source,
  food: { countries = [], barcode = null } = {},
}: FoodSourceMarkProps): ReactElement | null {
  const { user } = useApp()
  const from = sourceOf(source)
  const country = from?.country ?? countryOf({ countries, barcode }, user.settings.offCountry)
  if (country) {
    const place = new Intl.DisplayNames([user.locale], { type: 'region' }).of(country)
    return <UiFlag country={country} label={from?.country ? from.name : place} isMark />
  }
  const sign = countries.length > 1 ? 'globe' : FOOD_SOURCE_SIGNS[source]?.icon
  return sign ? <UiIcon name={sign} look="mark" label={from?.name} /> : null
}
