import { describe, expect } from 'vitest'
import { nutrients } from '@/contracts/nutrients'
import { profile } from '@/contracts/profile'
import { addDays } from '@/domain/days'
import { END, MAN_PROFILE } from '../../plugins/builders/nutrientDays'
import { person, weighed } from '../../plugins/builders/pastWeeks'
import { it as base } from '../../plugins/it'

/** `needs()`: what the person needs on the day END, by nutrient */
const it = base.extend('needs', ({ app }) => async (): Promise<Record<string, number | undefined>> => {
  const { needs } = await app.ask(nutrients.needs, { query: { date: END } })
  return needs
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('needs, what a person needs a day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is what the Nutrients page holds the average against', async ({ app, needs }) => {
    const id = await person({ ...MAN_PROFILE, heightCm: 180, everyday: 'heavy', trainingDays: 5 })
    await weighed(id, '2026-10-01', 90)
    const { items } = await app.ask(nutrients.report, { query: { from: addDays(END, -6), to: END } })
    const onThePage = Object.fromEntries(items.map(({ code, reference }) => [code, reference]))
    expect(await needs()).toEqual(onThePage)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes with the energy the body burns: the 2,000 kcal of a label until it is known', async ({ needs }) => {
    // EFSA 2014: 1.6 mg niacin for each MJ, 2,000 kcal are 8.37 MJ
    const id = await person({ sex: 'male', birthYear: 1996, heightCm: null })
    expect((await needs()).vitamin_b3).toBeCloseTo(13.4, 1)
    await person({ sex: 'male', birthYear: 1996, heightCm: 180, everyday: 'heavy', trainingDays: 5 })
    await weighed(id, '2026-10-01', 90)
    expect((await needs()).vitamin_b3).toBeGreaterThan(20)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is the number a person chose for themselves', async ({ app, needs }) => {
    await person(MAN_PROFILE)
    await app.ask(profile.change, { body: { settings: { nutrientRefs: { iron: 5 } } } })
    expect((await needs()).iron).toBe(5)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('needs a real day', async ({ app }) => {
    expect(await app.refusal(nutrients.needs, { query: { date: 'today' } })).toBe('invalid_input')
  })
})
