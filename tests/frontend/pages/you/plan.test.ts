import { describe, expect } from 'vitest'
import { energy } from '@/shared/schemas/energy/energy'
import { checkIns } from '@/shared/schemas/energy/checkIns'
import { goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { profile } from '@/shared/schemas/profile/profile'
import { TODAY } from '../../../plugins/clock'
import { person } from '../../../plugins/builders/pastWeeks'
import { losing, newcomer, planned } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the page of the plan', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('works out the day again with every number that is typed, and saves what it shows', async ({ app, page }) => {
    await planned(app)
    await page.open('/settings/plan')
    expect(page.text()).toContain(
      'Every day Energy 1,610 kcal Protein 90 g Carbs 190 g Fat 55 g Water 2,100 ml Fibre, sugar, salt',
    )

    await page.tap('Protein')
    expect(page.text()).toContain('2 g/kg of lean mass (45 kg) Automatic My own 90 g')
    await page.tap('My own')
    await page.type('Protein', '150')
    await page.tap('Done')
    expect(page.text(), 'the carbohydrate takes what is left').toContain('Protein Your own 150 g Carbs 130 g Fat 55 g')

    await page.tap('Carbs')
    await page.tap('My own')
    await page.type('Carbs', '100')
    await page.tap('Done')
    expect(page.text(), 'once it is typed too, the fat does').toContain(
      'Carbs Your own 100 g Fat 70 g Water 2,100 ml Macros add up to 1,630 kcal',
    )

    await page.tap('Fibre, sugar, salt')
    await page.type('Fibre', '30')
    await page.tap('Save')
    expect(page.text()).toContain('Plan changed Undo')
    expect(page.has('Save'), 'nothing is left to save').toBe(false)
    const saved = (await app.ask(targets.get, { params: { date: TODAY } })).base
    expect(saved).toMatchObject({ energy: 1610, protein: 150, carbohydrate: 100, fat: 70, fibre: 30 })

    await page.tap('Protein')
    expect(page.text()).toContain('Automatic gives 90 g. 2 g/kg of lean mass')
    await page.tap('Automatic')
    await page.tap('Done')
    expect(page.row('Protein'), 'one goes back to what the rules give').toBe('90 g')
    await page.tap('Undo')
    expect((await app.ask(profile.get, {})).item.settings.ownTargets).toEqual({})
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('turns the goal with the weight that is typed, and says what no plan can reach', async ({ app, page }) => {
    await planned(app)
    await page.open('/settings/plan')

    await page.tap('Fast')
    await page.type('Goal weight', '61')
    expect(page.isOn('Fast'), 'the pace stays with the same goal').toBe(true)
    await page.type('Goal weight', '80')
    expect(page.row('Goal'), 'above the weight of today').toBe('Gain weight')
    expect(page.isOn('Normal')).toBe(true)
    await page.type('Goal weight', '70.2')
    expect(page.row('Goal'), 'the weight of today').toBe('Hold my weight')
    expect(page.has('Normal'), 'which has no pace').toBe(false)
    await page.type('Goal weight', '900')
    expect(page.text()).toContain('Between 30 kg and 300 kg')

    await page.type('Goal weight', '45')
    expect(page.text(), 'too light for the height').toContain('At least 50.4 kg for your height')
    expect(page.text()).toContain('Stops at 50.3 kg')
    expect(page.text(), 'and it says so once').not.toContain('No deficit at this weight')
    await page.tap('Save')
    expect((await app.ask(goals.list, {})).current?.targetKg, 'which cannot be saved').toBe(60)

    await page.type('Goal weight', '60')
    await page.tap('Goal')
    await page.tap('Gain weight')
    expect(page.value('Goal weight'), 'a weight on the other side is let go').toBe('')
    await page.tap('Goal')
    await page.tap('Build muscle, lose fat')
    expect(page.text()).toContain('Goal Build muscle, lose fat')
    expect(page.has('Fast'), 'which has one pace').toBe(false)
    await page.tap('Save')
    expect((await app.ask(goals.list, {})).current).toMatchObject({ kind: 'recomp', pctPerWeek: -0.1 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a pace, the kilos of a week, a day or the calories, and works out the others', async ({ app, page }) => {
    await planned(app)
    await page.open('/settings/plan')

    await page.tap('Fast')
    expect(page.text()).toContain('A week 0.52 kg')
    await page.tap('Custom')
    expect(page.text(), 'it starts from the pace before').toContain('A week 0.52 kg')
    await page.type('A week', '1.6')
    expect(page.text()).toContain('At most 0.94 kg: that is 800 kcal a day Under 1,200 kcal a day')
    await page.type('A week', '0.5')
    expect(page.text()).toContain('Reached')
    await page.tap('Normal')
    await page.type('Goal weight', '61')
    await page.tap('Custom')
    expect(page.value('A week'), 'what was typed is found again').toBe('0.5')

    await page.tap(/^Reached/)
    await page.tap('Next')
    await page.tap('Wednesday 30 June')
    expect(page.text()).toContain('Reached 30 June')
    await page.type('Goal weight', '65')
    expect(page.text(), 'the day stays, and asks for less a week').toContain('Reached 30 June')
    await page.tap('Normal')
    await page.tap('Custom')
    expect(page.text(), 'and is found again').toContain('Reached 30 June')

    await page.tap('Energy')
    expect(page.text()).toContain('kcal to hold your weight, minus')
    await page.tap('My own')
    await page.type('Energy', '1750')
    await page.tap('Done')
    expect(page.text()).toContain('Energy Your own 1,750 kcal')
    await page.tap('Save')
    const { current } = await app.ask(goals.list, {})
    expect(current).toMatchObject({ pace: 'custom', kcalPerDay: 1750, targetKg: 65, reachOn: null, kgPerWeek: null })
    expect((await app.ask(energy.get, { query: { date: TODAY } })).ready).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says where a pace, a day or calories of their own go too far, and does not save them', async ({ app, page }) => {
    await planned(app)
    await page.open('/settings/plan')
    await page.tap('Custom')
    await page.tap(/^Reached/)
    for (let month = 7; month > 1; month--) await page.tap('Previous')
    await page.tap('Friday 15 January')
    expect(page.text(), 'ten kilos in 18 days').toContain('Reached 15 January 20 March at the earliest, on 800 kcal')
    await page.type('A week', '0')
    expect(page.text().match(/At least 0.01 kg/g), 'and says so once').toHaveLength(1)
    await page.tap('Energy')
    await page.tap('My own')
    await page.type('Energy', '700')
    await page.tap('Done')
    expect(page.text()).toContain('At least 800 kcal')
    await page.tap('Energy')
    await page.type('Energy', '5000')
    await page.tap('Done')
    expect(page.text(), 'more than what holds the weight').toContain('At most 2,080 kcal')
    await page.tap('Save')
    expect((await app.ask(goals.list, {})).current?.kcalPerDay ?? null).toBeNull()
    await page.tap('Goal')
    await page.tap('Gain weight')
    await page.tap('Energy')
    await page.tap('My own')
    await page.type('Energy', '1500')
    await page.tap('Done')
    expect(page.text(), 'less than what holds it').toContain('At least 2,090 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('does not take the numbers of a pace for typed ones, once the weight has changed', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/plan')
    await page.type('Goal weight', '60')
    await page.tap('Fast')
    await page.tap('Save')
    await page.open('/settings/body')
    await page.tap('Weight')
    await page.type('Weight', '64')
    await page.tap('Save')
    expect(page.row('Weight')).toBe('64.0 kg')
    await page.open('/settings/plan')
    expect(page.text(), 'four kilos left instead of ten').toContain('Reached 20 February')
    expect(page.text()).not.toContain('Your own')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says why what there is to eat today is not yet what the plan comes to', async ({ app, page }) => {
    await losing(app, { days: 6, burn: 2900, kcal: 2250 })
    await page.open('/settings/plan')
    expect(page.text(), 'the plan of now needs no words').not.toContain('Later')
    await page.type('Goal weight', '62')
    expect(page.text()).toContain('Later 2,100 kcal More logged days make this surer.')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes in steps to what is far from the target of now', async ({ app, page }) => {
    await losing(app, { days: 40, burn: 2900, kcal: 2250 })
    await page.open('/settings/plan')
    await page.type('Goal weight', '62')
    expect(page.text()).toContain('2,330 kcal for now, on the way to 2,360 kcal.')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offers no second step on the day of a check-in', async ({ app, page }) => {
    await losing(app, { days: 40, burn: 2900, kcal: 2250 })
    await app.ask(checkIns.add, { query: { date: TODAY }, body: { action: 'accept' } })
    await page.open('/settings/plan')
    expect(page.row('Energy')).toBe('2,330 kcal')
    expect(page.text()).not.toContain('on the way to')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says that the goal is reached, whatever the pace', async ({ app, page }) => {
    await newcomer(app)
    await app.ask(goals.add, { query: { date: TODAY }, body: { kind: 'lose', pctPerWeek: -0.5, targetKg: 75 } })
    await page.open('/settings/plan')
    await page.tap('Fast')
    expect(page.text()).toContain('Goal weight reached')
    expect(page.text(), 'what holds the weight').toContain('Energy 2,090 kcal')
    await page.tap('Custom')
    expect(page.has(/^Reached/), 'no day to reach it on').toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says nothing about macros while the target has none', async ({ app, page }) => {
    await planned(app)
    await app.ask(targets.save, { params: { date: TODAY }, body: { targets: { energy: 2000 }, source: 'manual' } })
    await page.open('/settings/plan')
    expect(page.text()).toContain('2,000 kcal')
    expect(page.text()).not.toContain('Macros add up')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the numbers by hand while a fact is missing', async ({ app, page }) => {
    await newcomer(app)
    await person({ heightCm: null, sex: null })
    await page.open('/settings/body')
    expect(page.text()).toContain('Calculate as Not set')
    expect(page.row('Height')).toBe('Not set')
    await page.open('/settings/plan')
    expect(page.text()).toContain('Some facts are missing Set up Every day Energy')
    await page.type('Energy', '2000')
    await page.type('Protein', '100')
    await page.tap('Save')
    expect(page.text(), 'there was nothing to go back to').not.toContain('Undo')
    await page.type('Energy', '1900')
    await page.tap('Save')
    expect((await app.ask(targets.get, { params: { date: TODAY } })).base).toEqual({ energy: 1900, protein: 100 })
    await page.tap('Undo')
    expect(page.value('Energy')).toBe('2000')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives a weekday more, takes it from the others, and forgets it all at once', async ({ app, page }) => {
    await planned(app)
    await page.open('/settings/plan')
    await page.tap('Save')
    await page.open('/you')
    await page.open('/settings/plan')
    expect(page.text(), 'what was saved is no number of their own').not.toContain('Your own')
    const amounts = async (): Promise<readonly number[] | null> =>
      (await app.ask(profile.get, {})).item.settings.weekdayKcal
    const onSaturday = async (): Promise<number | undefined> =>
      (await app.ask(targets.get, { params: { date: '2027-01-02' } })).current?.energy
    await page.tap('Different by weekday')
    expect(page.sheet(), 'it begins with the same for all').toContain('Monday 1610 kcal Tuesday 1610 kcal')
    expect(page.has('Balance the week'), 'nothing to balance').toBe(false)
    await page.type('Saturday', '2000')
    expect(page.sheet()).toContain(
      'Friday 1610 kcal Saturday 2000 kcal Sunday 1610 kcal Change over the week +390 kcal',
    )
    expect(await amounts(), 'Sunday first').toEqual([0, 0, 0, 0, 0, 0, 390])
    expect(await onSaturday()).toBe(2000)
    await page.tap('Balance the week')
    expect(page.sheet()).toContain('Friday 1520 kcal Saturday 2000 kcal Sunday 1550 kcal Change over the week 0 kcal')
    await page.tap('Close')
    await page.tap('Weekdays')
    expect(page.sheet(), 'it opens again').toContain('Saturday 2000 kcal')
    await page.tap('Close')
    await page.tap('Different by weekday')
    expect(page.has('Weekdays')).toBe(false)
    expect(await amounts()).toBeNull()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is in the units of the person', async ({ app, page }) => {
    await planned(app, { unitSystem: 'imperial', energyUnit: 'kj' })
    await page.open('/settings/plan')
    expect(page.text()).toContain('Energy 6,736 kJ Protein 90 g')
    expect(page.text()).toContain('Fast Custom A week 0.77 lb Reached')
    await page.tap('Water')
    await page.tap('My own')
    await page.type('Water', '80')
    await page.tap('Done')
    await page.type('Goal weight', '140')
    await page.tap('Save')
    expect(page.text()).toContain('Water Your own 80 fl oz')
    expect((await app.ask(targets.get, { params: { date: TODAY } })).base?.water).toBeCloseTo(2366, -1)
    expect((await app.ask(goals.list, {})).current?.targetKg).toBeCloseTo(63.5, 1)
  })
})
