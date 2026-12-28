import { describe, expect, it } from 'vitest'
import { detailRows } from '@/features/today/detailRows'

const NOBODY = { overview: null, showMicronutrients: [] }

describe('the nutrients of a day', () => {
  it('leaves out what is neither in the food nor a goal, and puts what the card shows last', () => {
    const totals = { energy: 500, protein: 20, sodium: 900 }
    expect(detailRows({ totals, targets: { saturatedFat: 20 }, ...NOBODY })).toEqual([
      'saturated_fat',
      'sodium',
      'energy',
      'protein',
    ])
  })

  it('shows what the person chose once', () => {
    const totals = { fibre: 8, iron: 4, protein: 20 }
    const overview = { tiles: [], more: ['iron', 'fibre', 'protein'] }
    expect(detailRows({ totals, targets: null, overview, showMicronutrients: [] })).toEqual([
      'fibre',
      'iron',
      'protein',
    ])
  })
})
