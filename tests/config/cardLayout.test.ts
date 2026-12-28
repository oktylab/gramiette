import { describe, expect, it } from 'vitest'
import { type Layout, layoutOf, moved, type StoredLayout } from '@/config/cardLayout'

// A screen of four cards. `b` cannot be switched off, `d` is off for somebody new, and `sum` is a part of a card.
const SCREEN = { cards: ['a', 'b', 'c', 'd'], fixed: ['b'], extras: ['sum'], offAtFirst: ['d'] } as const
type Card = (typeof SCREEN.cards)[number]
const of = (stored: StoredLayout): Layout<Card, Card | 'sum'> => layoutOf<Card, 'sum'>(SCREEN, stored)

describe('the cards of a screen', () => {
  it('are the usual ones for somebody who never changed them', () => {
    const usual = { order: ['a', 'b', 'c', 'd'], hidden: ['d'], shown: ['a', 'b', 'c'], isDefault: true }
    for (const stored of [null, undefined, {}]) expect(of(stored)).toEqual(usual)
  })

  it('are the usual ones, too, when they were put back by hand', () => {
    expect(of({ order: ['a', 'b', 'c', 'd'], hidden: ['d'] }).isDefault).toBe(true)
    expect(of({ order: ['a', 'b', 'c', 'd'], hidden: [] }).isDefault).toBe(false)
    expect(of({ order: ['b', 'a', 'c', 'd'], hidden: ['d'] }).isDefault).toBe(false)
  })

  it('stand as they were put, without the ones that are off', () => {
    const { order, shown } = of({ order: ['d', 'c', 'b', 'a'], hidden: ['c', 'sum'] })
    expect(order).toEqual(['d', 'c', 'b', 'a'])
    expect(shown).toEqual(['d', 'b', 'a'])
  })

  it('cannot all be switched off, and a part of one can', () => {
    expect(of({ hidden: ['a', 'b', 'c', 'd', 'sum'] })).toMatchObject({
      hidden: ['a', 'c', 'd', 'sum'],
      shown: ['b'],
    })
  })

  it.each([
    [['a', 'b', 'd'], ['a', 'b', 'c', 'd'], 'c follows b'],
    [['d', 'b', 'a'], ['d', 'b', 'c', 'a'], 'c follows b, wherever that was put'],
    [['c', 'd'], ['a', 'b', 'c', 'd'], 'nothing is before a, and b follows it'],
    [['d', 'c', 'b'], ['a', 'd', 'c', 'b'], 'a goes first'],
  ])('saved as %j get the ones that came later: %j, because %s', (order, all, _why) => {
    expect(of({ order }).order).toEqual(all)
  })

  it.each([
    [{ order: 'a', hidden: 'a' }, ['a', 'b', 'c', 'd'], ['d'], 'no lists at all'],
    [
      { order: ['b', 'gone', 'b', 3, '__proto__', 'a', 'c', 'd'], hidden: ['c', 'gone', null, 'c'] },
      ['b', 'a', 'c', 'd'],
      ['c'],
      'what is not known here, and what is there twice',
    ],
  ])('read from %j are %j without %j: %s is left out', (stored, order, hidden, _what) => {
    expect(of(stored)).toMatchObject({ order, hidden })
  })
})

it.each([
  ['b', 1, 'acb'],
  ['b', -1, 'bac'],
  ['a', -1, 'abc'],
  ['c', 1, 'abc'],
  ['x', 1, 'abc'],
] as const)('%s moved by %i gives %s', (card, by, order) => {
  expect(moved(['a', 'b', 'c'], card, by).join('')).toBe(order)
})
