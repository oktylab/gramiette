import type { ReactElement } from 'react'
import { Flag, Icon } from '@/components/ui'
import { sourceOf } from '@/config/foodSources'
import type { Food } from '@/contracts/foods'
import { useApp } from '@/page/app/useApp'
import { countryOf } from '@/rules/foods/countryOf'
import { SIGNS } from './SourceMark.const'

interface SourceMarkProps {
  source: string
  /** a product shows where it is sold */
  food?: Partial<Pick<Food, 'countries' | 'barcode'>>
}

// Where a food comes from, as one small sign: a flag for a food table or a product, a barcode for a product of which
// nobody said where it is sold, a person for what is their own.
export function SourceMark({
  source,
  food: { countries = [], barcode = null } = {},
}: SourceMarkProps): ReactElement | null {
  const { user } = useApp()
  const from = sourceOf(source)
  const country = from?.country ?? countryOf({ countries, barcode }, user.settings.offCountry)
  if (country) {
    const place = new Intl.DisplayNames([user.locale], { type: 'region' }).of(country)
    return <Flag country={country} label={from?.country ? from.name : place} className="srcmark" />
  }
  const sign = countries.length > 1 ? 'globe' : SIGNS[source]
  return sign ? <Icon name={sign} className="srcmark" label={from?.name} /> : null
}
