import { describe, expect, it } from 'vitest'
import { DRINKS } from '@/config/drinks'
import { factsOf } from '@/features/food/drinks/factsOf'

const factsAbout = (id: string, ml: number): unknown =>
  DRINKS.filter((drink) => drink.id === id).flatMap((drink) => factsOf(drink, ml))

describe('what is worth saying about a drink', () => {
  it('is what so much of it holds', () => {
    expect(factsAbout('soda', 500)).toEqual([
      { code: 'energy', value: 210 },
      { code: 'sugars', value: 53 },
    ])
  })

  it('is nothing for water, and no traces', () => {
    expect(factsAbout('water', 1000)).toEqual([])
    expect(factsAbout('diet', 100)).toEqual([])
  })
})
