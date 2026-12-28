import { describe, expect, it } from 'vitest'
import { missingWords } from '@/components/food'
import { translator } from '@/i18n'

const t = translator('en')

describe('what a grey button says is missing', () => {
  it('asks for powder or drink, and for dry or prepared where the values are per 100 g', () => {
    expect(missingWords(null, { basisUnit: 'ml' }, t)).toBe('Powder or drink?')
    expect(missingWords(null, { basisUnit: 'g' }, t)).toBe('Dry or prepared?')
  })

  it('says that the powder has no values, and nothing once the drink was chosen', () => {
    expect(missingWords('sold', { basisUnit: 'ml' }, t)).toBe('Values are missing')
    expect(missingWords('prepared', { basisUnit: 'ml' }, t)).toBeNull()
  })
})
