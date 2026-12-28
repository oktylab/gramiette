import { describe, expect, it } from 'vitest'
import type { Entry } from '@/contracts/diaryEntries'
import { entryAmount } from '@/features/today/entryAmount'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'
import { entryOf, snapshotOf } from '../../builders/diary'

const fmt = makeFormat({ locale: 'en', unitSystem: 'metric', energyUnit: 'kcal' })
const amountOf = (over: Partial<Entry>): string => entryAmount(entryOf(over), translator('en'), fmt)

const bread = snapshotOf({
  servings: [
    { id: 'slice', label: 'slice', quantity: 30, unit: 'g' },
    { id: 'cup', label: '250 ml', quantity: 250, unit: 'ml' },
  ],
  defaultServingId: 'slice',
})

describe('the amount of an entry', () => {
  it('is what was weighed', () => {
    expect(amountOf({ amount: 150 })).toBe('150 g')
  })

  it('says what portions weigh', () => {
    const entry = { amount: 2, unit: 'serving:slice', equivalentQuantity: 60, equivalentUnit: 'g' as const }
    expect(amountOf({ ...entry, snapshot: bread })).toBe('2 × slice (60 g)')
  })

  it('does not say the same amount twice', () => {
    const entry = { amount: 1, unit: 'serving:cup', equivalentQuantity: 250, equivalentUnit: 'ml' as const }
    expect(amountOf({ ...entry, snapshot: bread })).toBe('250 ml')
  })

  it('is empty for a name with numbers typed by hand', () => {
    expect(amountOf({ amount: 1, unit: 'serving', snapshot: snapshotOf({ source: 'custom' }) })).toBe('')
  })
})
