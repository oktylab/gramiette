import { describe, expect } from 'vitest'
import { checkIns } from '@/shared/schemas/energy/checkIns'
import { goals } from '@/shared/schemas/energy/goals'
import { profile } from '@/shared/schemas/profile/profile'
import { targets } from '@/shared/schemas/energy/targets'
import { addDays } from '@/shared/utils/days'
import { TODAY } from '../../../plugins/clock'
import { ate, lived, person, weighed } from '../../../plugins/builders/pastWeeks'
import { losing, newcomer, planned } from '../../../plugins/builders/planned'
import { went } from '../../../plugins/builders/waysGone'
import { it } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the page of the math', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('adds up from the resting energy to what there is to eat, and shows how each number comes', async ({
    app,
    page,
  }) => {
    await planned(app, { trainingDays: 3 })
    await page.open('/settings/how')
    expect(page.text()).toContain('At rest 1,390 kcal Activity +695 kcal Training +83 kcal')
    const step = async (name: string): Promise<string> => {
      await page.tap(name)
      const words = page.sheet()
      await page.tap('Close')
      return words
    }
    expect(await step('At rest')).toContain('10 × 70 kg + 6.25 × 165 cm − 5 × 36 years − 161')
    expect(await step('Activity')).toContain('1,390 × (1.5 − 1) = +695 kcal')
    expect(await step('Training')).toContain('1,390 × 0.02 × 3 = +83 kcal')
    expect(await step('From your diary')).toContain(
      '~ 2,170 kcal Give or take 280 kcal First estimate 0 of 7 days, 1 of 4 weigh-ins',
    )
    expect(await step('At maintenance')).toContain('24 % of what you eat less = 0 kcal')
    expect(await step('For your pace')).toContain('0.35 kg × 7,213 kcal/kg ÷ 7 ÷ 0.76 = −475 kcal A kilo of body fat')
    expect(await step('Protein')).toContain('2.6 g × 44.8 kg ≈ 115 g 2.6 g/kg of lean mass (45 kg), because you train')
    expect(await step('Carbs')).toContain('(1,690 − 4 × 115 − 9 × 55) ÷ 4 ≈ 185 g The calories that are left')
    expect(await step('Fibre')).toContain('14 g × 1,690 ÷ 1,000 ≈ 25 g The least for adults')
    expect(await step('Water')).toContain(
      '30 ml × 68.5 kg + 150 ml ≈ 2,200 ml 30 ml/kg (69 kg), plus 150 ml for training',
    )
    expect(await step('Fat')).toContain('0.8 g × 68.5 kg ≈ 55 g 0.8 g/kg (69 kg)')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the training from the ways that were recorded, after four weeks', async ({ app, page }) => {
    const id = await planned(app, { trainingDays: 3 })
    await went(id, [1, 8, 15, 22, 28], [6000, 1800, 0])
    await page.open('/settings/how')
    await page.tap('Training')
    expect(page.sheet()).toContain('Training 40 kcal a day in the last 4 weeks = +40 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes by the diary once there is one, and says how much it waits', async ({ app, page }) => {
    const id = await person({ sex: 'female', birthYear: 1990, heightCm: 165 })
    await lived(id, { days: 60, kg: 80 })
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    await page.open('/settings/how')
    expect(page.text()).toContain(
      'From your diary +281 kcal Daily burn 2,510 kcal At maintenance +154 kcal For your pace 0 kcal To eat ≈ 2,660 kcal Out of 2,660 kcal',
    )
    await page.tap('From your diary')
    expect(page.sheet()).toContain('~ 2,510 kcal Give or take 140 kcal')
    expect(page.sheet()).toContain(
      'Logged days 19 of 21 Weigh-ins 21 Eaten 2,020 kcal Per week Planned 0 kg −0.71 kg Expected from your food −0.46 kg ±0.13',
    )
    await page.tap('Close')
    await page.tap('At maintenance')
    expect(page.sheet()).toContain('24 % of what you eat less = +154 kcal')
    await page.tap('Close')
    await page.tap('For your pace')
    expect(page.sheet(), 'there is no sum for who holds the weight').not.toContain('÷')
    await page.tap('Close')
    await page.tap('Fibre')
    expect(page.sheet(), 'more than the least for who eats this much').toContain('14 g per 1,000 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('still goes by a diary that was put down three weeks ago', async ({ app, page }) => {
    const id = await person()
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    await ate(id, addDays(TODAY, -60), Array<number>(40).fill(2500))
    for (const ago of [60, 53, 46, 39, 32, 25, 0]) await weighed(id, addDays(TODAY, -ago), 80)
    await page.open('/settings/how')
    await page.tap('From your diary')
    expect(page.sheet(), 'and does not ask for more days').toMatch(/2,\d\d0 kcal Give or take \d+ kcal From your diary/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('still guesses when the old diary had too few days to go by', async ({ app, page }) => {
    const id = await person()
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    await ate(id, addDays(TODAY, -60), Array<number>(3).fill(2500))
    for (const ago of [60, 0]) await weighed(id, addDays(TODAY, -ago), 80)
    await page.open('/settings/how')
    await page.tap('From your diary')
    expect(page.sheet()).toContain('First estimate 0 of 7 days, 1 of 4 weigh-ins')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what the plan and the target of now have between them, and why', async ({ app, page }) => {
    await losing(app, { days: 60, burn: 3200, kcal: 2000 })
    await page.open('/settings/how')
    expect(page.text()).toContain(
      'Your plan 2,826 kcal Held back for now −126 kcal To eat now 2,700 kcal Out of 2,700 kcal Protein 125 g',
    )
    await page.tap('Held back for now')
    expect(page.sheet()).toContain('15 % × (2,000 − 2,826) ≈ −126 kcal Your burn is not certain yet, so')
    await page.tap('Close')

    await page.open('/progress/checkin')
    await page.tap('Keep 2,000')
    await page.open('/settings/how')
    expect(page.text()).toContain(
      'Held back for now −826 kcal To eat now 2,000 kcal Out of 2,000 kcal Protein Your target: 130 g 125 g',
    )
    await page.tap('Held back for now')
    expect(page.sheet()).toContain('Your target stays as it is')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says which weight it took, once the person weighs something else', async ({ app, page }) => {
    const id = await person({ sex: 'female', birthYear: 1990, heightCm: 165 })
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    await weighed(id, '2026-11-01', 80)
    for (const day of ['2026-12-20', '2026-12-24', TODAY]) await weighed(id, day, 72)
    await page.open('/settings/how')
    await page.tap('At rest')
    expect(page.sheet()).toContain('your first weight, 80.0 kg')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes how it is worked out, and goes back to the usual', async ({ app, page }) => {
    await planned(app, { trainingDays: 3 })
    await page.open('/settings/how')
    await page.tap('At rest')
    await page.tap('Burn at rest')
    expect(page.sheet()).toContain(
      '1,390 kcal a day, by Mifflin St Jeor Automatic The best one for what the app knows of you',
    )
    await page.tap(/Katch/)
    expect((await app.ask(profile.get, {})).item.settings.energyModel).toEqual({ resting: 'katch' })
    expect(page.sheet()).toContain('21.6 × 44.8 kg lean + 370 = 1,338 kcal')
    await page.tap('Close')
    expect(page.has('Usual settings'), 'as soon as one is changed').toBe(true)
    await page.tap('Protein')
    await page.tap('Protein by')
    expect(page.sheet()).toContain('45 kg of your 70 kg count')
    await page.tap(/^Lean mass/)
    await page.tap('Protein per kg')
    expect(page.sheet()).toContain('Higher, because you train 3 times a week')
    await page.tap('My own')
    await page.type('Protein per kg', '2')
    await page.tap('Done')
    expect(page.sheet()).toContain('2 g × 44.8 kg ≈ 90 g')
    await page.tap('Close')
    await page.tap('Check-in every')
    expect(page.sheet()).toBe('Check-in every Looks at your weight and food, then proposes a target 7 days Done')
    await page.type('Check-in every', '10')
    await page.tap('Done')
    expect(page.row('Check-in every')).toBe('10 days')
    await page.tap('Check-in every')
    await page.tap('More')
    await page.tap('Back to 7 days')
    await page.tap('Done')
    expect(page.row('Check-in every')).toBe('7 days')
    await page.tap('Usual settings')
    expect((await app.ask(profile.get, {})).item.settings.energyModel).toEqual({})
    await page.tap('Undo')
    expect((await app.ask(profile.get, {})).item.settings.energyModel).toEqual({ resting: 'katch', proteinPerKg: 2 })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the page of the history', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the targets of every day they changed, the newest first', async ({ app, page }) => {
    await newcomer(app)
    await app.ask(targets.save, {
      params: { date: '2026-12-01' },
      body: { targets: { energy: 2000, protein: 100 }, source: 'manual' },
    })
    await app.ask(targets.save, { params: { date: TODAY }, body: { targets: { energy: 1800 }, source: 'manual' } })
    await page.open('/settings/history')
    expect(page.text()).toContain('28 December 2026 1,800 kcal 1 December 2026 Protein 100 g 2,000 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is empty until the first targets are saved', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/history')
    expect(page.text()).toContain('No changes yet')
    await page.open('/settings/plan')
    await page.type('Goal weight', '60')
    await page.tap('Save')
    await page.open('/settings/history')
    expect(page.text()).toContain('28 December 2026 Protein')
    expect(page.text()).not.toContain('No changes yet')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has what was decided at each check-in, and what the numbers were then', async ({ app, page }) => {
    await lived(await person(), { days: 60, burn: 2500, deficit: 0 })
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    await app.ask(goals.add, {
      query: { date: TODAY },
      body: { kind: 'lose', pctPerWeek: -0.6, startedOn: '2026-10-30' },
    })
    await app.ask(checkIns.add, { query: { date: TODAY }, body: { action: 'accept' } })
    await page.open('/settings/history')
    expect(page.text()).toContain('28 December 2026 Protein 125 g, Carbs 245 g, Fat 65 g 2,070 kcal')
    await page.tap('Past check-ins')
    expect(page.row('On course'), 'there was no target before').toBe('28 Dec 2026 ? → 2,070')
    await page.tap('On course')
    expect(page.sheet()).toBe(
      '28 December 2026 On course Accepted Daily target ? → 2,070 kcal Burned a day ~2,616 ±126',
    )
  })
})
