import type { ReactElement } from 'react'
import { Flag, Icon } from '@/components/ui'
import { sourceOf } from '@/config/foodSources'
import type { Food } from '@/contracts/foods'
import { useApp } from '@/page/app/useApp'
import { countryOf } from '@/rules/foods/barcodeCountries'

const SIGNS: Partial<Record<string, string>> = {
  off: 'barcode',
  user: 'person',
  custom: 'person',
  recipe: 'bowl',
  csv: 'file',
}

interface SourceMarkProps {
  source: string
  food?: Partial<Pick<Food, 'countries' | 'barcode'>>
}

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
