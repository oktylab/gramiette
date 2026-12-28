import { asWritten, knownAllergen } from '@/domain/allergens'
import type { T } from '@/i18n'

export function allergenNames(ids: string[], t: T): string {
  const names = ids.map((id) => {
    const known = knownAllergen(id)
    return known ? t(`allergen.${known}`) : asWritten(id)
  })
  return names.join(', ')
}
