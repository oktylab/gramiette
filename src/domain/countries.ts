import { plainText } from './plainText'

// Open Food Facts names a country by its English name as a slug (en:switzerland). Only these differ from the names
// of Unicode.
const NAMED_OTHERWISE: Partial<Record<string, string>> = {
  CD: 'Democratic Republic of the Congo',
  CG: 'Republic of the Congo',
  CZ: 'Czech Republic',
  MO: 'Macau',
  PS: 'State of Palestine',
  TR: 'Turkey',
}

// Regions of Unicode in which nobody buys food under a country's name: unions, test codes, an unknown one, and the
// places without a people or a flag of their own.
const NO_COUNTRY = ['AQ', 'CP', 'CQ', 'DG', 'EA', 'EU', 'EZ', 'QO', 'UM', 'UN', 'XA', 'XB', 'XK', 'ZZ']

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

const ENGLISH = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function englishName(code: string): string | null {
  if (!/^[A-Z]{2}$/.test(code) || NO_COUNTRY.includes(code)) return null
  return ENGLISH.of(code) ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ISO 3166, two letters. A code that was given up, like DD, still has a name, which is that of its successor.
export function countryCodes(): string[] {
  return LETTERS.flatMap((first) => LETTERS.map((second) => first + second)).filter(
    (code) => new Intl.Locale(`und-${code}`).region === code && englishName(code) !== null,
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function offCountryTag(code: string): string | null {
  const name = englishName(code)
  if (name === null) return null
  // "St. Lucia", "Hong Kong SAR China", "Myanmar (Burma)", "Trinidad & Tobago"
  const full = (NAMED_OTHERWISE[code] ?? name).replace(/^St\. /, 'Saint ').replace(/ SAR China$| \(.+\)$/, '')
  const words = plainText(full.replace('&', 'and')).match(/[a-z0-9]+/g) ?? []
  return `en:${words.join('-')}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// By the tag of Open Food Facts. What is no country (en:world) or not in English is not in it.
export function countriesByOffTag(): Map<string, string> {
  return new Map(countryCodes().map((code) => [offCountryTag(code) ?? '', code]))
}
