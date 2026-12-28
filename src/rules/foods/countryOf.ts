import { barcodeCountry } from '@/domain/barcodeCountries'

interface Sold {
  /** ISO codes */
  countries: string[]
  barcode: string | null
}

// The one country a product is shown with: the person's own when it is sold there, the only one it is sold in, or of
// several the one its barcode is from. Null when nobody can tell.
export function countryOf({ countries, barcode }: Sold, home: string | null): string | null {
  if (home && countries.includes(home)) return home
  if (countries.length < 2) return countries[0] ?? null
  return countries.find((country) => country === barcodeCountry(barcode ?? '')) ?? null
}
