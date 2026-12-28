import { describe, expect, it } from 'vitest'
import { nutrients } from '@/contracts/nutrients'
import { profile } from '@/contracts/profile'
import { addDays } from '@/domain/days'
import { END, MAN } from '../../builders/nutrientDays'
import { person, weighed } from '../../builders/pastWeeks'
import { openApp } from '../../support/openApp'

describe('what a person needs a day', () => {
  const app = openApp()
  const needsOn = async (date: string): Promise<Record<string, number | undefined>> =>
    (await app.ask(nutrients.needs, { query: { date } })).needs

  it('is what the Nutrients page holds the average against', async () => {
    const id = await person({ ...MAN, heightCm: 180, everyday: 'heavy', trainingDays: 5 })
    await weighed(id, '2026-10-01', 90)
    const { items } = await app.ask(nutrients.report, { query: { from: addDays(END, -6), to: END } })
    const onThePage = Object.fromEntries(items.map(({ code, reference }) => [code, reference]))
    expect(await needsOn(END)).toEqual(onThePage)
  })

  it('goes with the energy the body burns: the 2,000 kcal of a label until it is known', async () => {
    // EFSA 2014: 1.6 mg niacin for each MJ, 2,000 kcal are 8.37 MJ
    const id = await person({ sex: 'male', birthYear: 1996, heightCm: null })
    expect((await needsOn(END)).vitamin_b3).toBeCloseTo(13.4, 1)
    await person({ sex: 'male', birthYear: 1996, heightCm: 180, everyday: 'heavy', trainingDays: 5 })
    await weighed(id, '2026-10-01', 90)
    expect((await needsOn(END)).vitamin_b3).toBeGreaterThan(20)
  })

  it('is the number a person chose for themselves', async () => {
    await person(MAN)
    await app.ask(profile.change, { body: { settings: { nutrientRefs: { iron: 5 } } } })
    expect((await needsOn(END)).iron).toBe(5)
  })

  it('needs a real day', async () => {
    expect(await app.refusal(nutrients.needs, { query: { date: 'today' } })).toBe('invalid_input')
  })
})
