import { describe, expect, it } from 'vitest'
import type { RecipeUse } from '@/domain/recipes'
import { hasLoop, reaches, upwards } from '@/rules/meals/recipeTree'

const pair = (outer: string, inner: string): RecipeUse => ({ outer, inner })

// a lasagne uses a sauce and a béchamel, both use a stock
const USES = [pair('lasagne', 'sauce'), pair('lasagne', 'bechamel'), pair('sauce', 'stock'), pair('bechamel', 'stock')]

describe('reaches', () => {
  it('finds a recipe at any depth below, and itself', () => {
    expect(reaches(USES, ['lasagne'], 'stock')).toBe(true)
    expect(reaches(USES, ['stock'], 'stock')).toBe(true)
    expect(reaches(USES, ['stock'], 'lasagne')).toBe(false)
    expect(reaches(USES, [], 'stock')).toBe(false)
  })

  it('ends on a loop that is already there', () => {
    expect(reaches([pair('a', 'b'), pair('b', 'a')], ['a'], 'c')).toBe(false)
  })
})

describe('hasLoop', () => {
  it('tells a loop from a recipe used twice', () => {
    expect(hasLoop([])).toBe(false)
    expect(hasLoop(USES)).toBe(false)
    expect(hasLoop([pair('a', 'a')])).toBe(true)
    expect(hasLoop([...USES, pair('stock', 'lasagne')])).toBe(true)
  })
})

describe('upwards', () => {
  it('puts nothing before what it uses', () => {
    const order = upwards(USES, 'stock')
    expect(order[0]).toBe('stock')
    expect(order.at(-1)).toBe('lasagne')
    expect([...order].sort()).toEqual(['bechamel', 'lasagne', 'sauce', 'stock'])
    expect(upwards(USES, 'lasagne')).toEqual(['lasagne'])
  })

  it('ends on a loop that is already there', () => {
    expect(upwards([pair('a', 'b'), pair('b', 'a')], 'a').sort()).toEqual(['a', 'b'])
  })
})
