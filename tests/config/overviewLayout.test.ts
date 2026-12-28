import { describe, expect, it } from 'vitest'
import { listedNutrients, MOST, OVERVIEW_TILES, overviewOf, overviewToKeep } from '@/config/overviewLayout'
import { ProfileInput } from '@/contracts/profile'
import { NUTRIENT_CODES } from '@/domain/nutrients'

describe('what the overview shows beside the calories', () => {
  it('is nothing until something is chosen', () => {
    for (const stored of [null, undefined, {}, { tiles: 'sodium' }]) expect(overviewOf(stored)).toEqual({ tiles: [] })
  })

  it('is what was chosen, in that order, once each', () => {
    expect(overviewOf({ tiles: ['sodium', 'fat', 'sodium'] }).tiles).toEqual(['sodium', 'fat'])
  })

  it('is not what has a card or no place here, and never more than fits', () => {
    expect(overviewOf({ tiles: ['water', 'zinc', 'sugars', null, 'supplements'] }).tiles).toEqual(['sugars'])
    expect(overviewOf({ tiles: [...OVERVIEW_TILES] }).tiles).toEqual(OVERVIEW_TILES.slice(0, MOST.tiles))
  })
})

describe('the nutrients in the details', () => {
  it('are fibre, sugars and the ones of the person, until a list is made', () => {
    expect(listedNutrients(null, ['zinc', 'sugars', 'no nutrient'])).toEqual(['fibre', 'sugars', 'zinc'])
  })

  it('are the list, any nutrient but the energy, which stands above it', () => {
    expect(listedNutrients({ more: ['caffeine', 'energy', 'zinc', 'caffeine', 5] }, ['iron'])).toEqual([
      'caffeine',
      'zinc',
    ])
  })

  it('are none when the list was emptied', () => {
    expect(listedNutrients({ more: [] }, ['iron'])).toEqual([])
  })

  it('end somewhere', () => {
    expect(NUTRIENT_CODES.length).toBeGreaterThan(MOST.listed + 1)
    expect(listedNutrients({ more: [...NUTRIENT_CODES] }, [])).toHaveLength(MOST.listed)
  })
})

describe('what is kept of it', () => {
  it.each([[null], [{ tiles: ['zinc'] }], [{ tiles: [], compact: true }], [{ compact: 'false' }]])(
    'is nothing for %j, so that a better default reaches the person',
    (stored) => {
      expect(overviewToKeep(stored)).toBeNull()
    },
  )

  it.each([
    [{ tiles: ['fibre', 'zinc'] }, { tiles: ['fibre'] }],
    [{ more: [] }, { tiles: [], more: [] }],
    [
      { tiles: [], compact: false },
      { tiles: [], compact: false },
    ],
  ])('is for %j what was chosen', (stored, kept) => {
    expect(overviewToKeep(stored)).toEqual(kept)
  })

  it('goes through the same on the way into the profile', () => {
    const saved = (overview: unknown): unknown => ProfileInput.parse({ settings: { overview } }).settings?.overview
    expect(saved({ tiles: ['fat', 'zinc'], more: ['energy', 'iron'] })).toEqual({ tiles: ['fat'], more: ['iron'] })
    expect(saved({ tiles: [] })).toBeNull()
    expect(saved(null)).toBeNull()
    expect(() => saved({ tiles: 'fat' })).toThrow()
  })
})
