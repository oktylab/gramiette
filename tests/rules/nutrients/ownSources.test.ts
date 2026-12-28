import { describe, expect, it } from 'vitest'
import { ownSources } from '@/rules/nutrients/ownSources'

const ate = (name: string, iron?: number, foodId: string | null = null): Parameters<typeof ownSources>[1][number] => ({
  name,
  foodId,
  nutrients: iron === undefined ? {} : { iron },
})

describe('what a person already eats', () => {
  it('ranks by the usual portion, not by how often', () => {
    const eaten = [ate('Bread', 1), ate('Bread', 2), ate('Bread', 3), ate('Lentils', 6), ate('Water', 0), ate('Pizza')]
    expect(ownSources('iron', eaten, 6)).toEqual([
      { name: 'Lentils', foodId: null, perPortion: 6, times: 1 },
      { name: 'Bread', foodId: null, perPortion: 2, times: 3 },
    ])
    expect(ownSources('iron', eaten, 1)).toHaveLength(1)
  })

  it('keeps two foods of one name apart, and calls a renamed food as it was called first', () => {
    const eaten = [ate('Bread', 1, 'a'), ate('Bread', 2, 'b'), ate('Rye bread', 3, 'a')]
    expect(ownSources('iron', eaten, 6)).toEqual([
      { name: 'Bread', foodId: 'a', perPortion: 2, times: 2 },
      { name: 'Bread', foodId: 'b', perPortion: 2, times: 1 },
    ])
  })
})
