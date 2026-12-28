import { describe, expect, it } from 'vitest'
import { searchWords, singular, waysToSay } from '@/rules/foods/searchWords'

describe('searchWords', () => {
  it('keeps together what is one thing in French, and knows it in English', () => {
    expect(searchWords('Pommes de terre')).toEqual({
      key: 'pommes de terre',
      tokens: ['pommes de terre'],
      english: ['potato'],
    })
  })

  it('leaves out connecting words, unless there is nothing else', () => {
    expect(searchWords('filet of cod with rice').tokens).toEqual(['filet', 'cod', 'rice'])
    expect(searchWords('the').tokens).toEqual(['the'])
  })

  it('looks for eight words at most', () => {
    expect(searchWords('b c e f g h i j k m').tokens).toEqual(['b', 'c', 'e', 'f', 'g', 'h', 'i', 'j'])
  })
})

it.each([
  ['lentilles', 'lentille'],
  ['gateaux secs', 'gateau secs'],
  ['riz', 'riz'],
  ['noix', 'noix'],
  ['pates', 'pates'],
])('takes %s for %s', (words, one) => expect(singular(words)).toBe(one))

it('says a word in its own language and in each English way', () => {
  expect(waysToSay('yaourts')).toEqual(['yaourt', 'yogurt'])
  expect(waysToSay('poivron')).toEqual(['poivron', 'pepper sweet', 'peppers bell'])
  expect(waysToSay('bread')).toEqual(['bread'])
})
