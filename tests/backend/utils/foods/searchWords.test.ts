import { describe, expect, it } from 'vitest'
import { searchWords, singular, waysToSay } from '@/backend/utils/foods/searchWords'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the words of a search', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep together what is one thing, without connecting words, and are eight at most', () => {
    expect(searchWords('Pommes de terre')).toEqual({
      key: 'pommes de terre',
      tokens: ['pommes de terre'],
      english: ['potato'],
    })
    expect(searchWords('filet of cod with rice').tokens).toEqual(['filet', 'cod', 'rice'])
    expect(searchWords('the').tokens, 'nothing else is there').toEqual(['the'])
    expect(searchWords('b c e f g h i j k m').tokens).toEqual(['b', 'c', 'e', 'f', 'g', 'h', 'i', 'j'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are found for one and for many, in their own language and in each English way', () => {
    const one = {
      lentilles: 'lentille',
      'gateaux secs': 'gateau secs',
      riz: 'riz',
      noix: 'noix',
      pates: 'pates',
    }
    for (const [words, word] of Object.entries(one)) expect.soft(singular(words), words).toBe(word)
    expect(waysToSay('yaourts')).toEqual(['yaourt', 'yogurt'])
    expect(waysToSay('poivron')).toEqual(['poivron', 'pepper sweet', 'peppers bell'])
    expect(waysToSay('bread')).toEqual(['bread'])
  })
})
