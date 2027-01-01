import { describe, expect, vi } from 'vitest'
import { readings } from '@/shared/schemas/body/readings'
import { goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { profile } from '@/shared/schemas/profile/profile'
import { TODAY } from '../../../plugins/clock'
import { newcomer } from '../../../plugins/builders/planned'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Answers = [question: string, answer: string][]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('heavyWorker', (): Answers => [
    ['What is your sex?', 'Male'],
    ['When were you born?', '2001'],
    ['How tall are you?', '184'],
    ['What do you weigh?', '95'],
    ['What is a normal day like?', 'Heavy physical work'],
    ['How many days a week do you train?', '0'],
    ['What do you want?', 'Lose weight'],
    ['What weight do you want to reach?', '80'],
  ])
  .extend('starts', ({ page }) => async (language = 'en-GB'): Promise<void> => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue(language)
    await page.open('/welcome')
    await page.tap('Start')
  })
  .extend('answers', ({ page }) => async (answers: Answers): Promise<void> => {
    for (const [question, answer] of answers) {
      if (!page.text().includes(question)) throw new Error(`${question} is not asked. It says: ${page.text()}`)
      if (page.has(question)) await page.type(question, answer)
      else await page.tap(answer)
      if (page.text().includes(question)) await page.tap('Continue')
    }
  })
  .extend('kept', ({ app }) => async (): Promise<Record<string, unknown>> => {
    const { sex, birthYear, heightCm, everyday, trainingDays, settings } = (await app.ask(profile.get, {})).item
    const { current } = await app.ask(goals.list, {})
    const { items } = await app.ask(readings.list, { query: { from: '2026-01-01', to: TODAY } })
    return {
      facts: [sex, birthYear, heightCm, everyday, trainingDays],
      isDone: settings.onboarded,
      weights: items.map(({ date, value }) => `${date} ${value}`),
      goal: current && [current.kind, current.pace, current.targetKg, current.kgPerWeek],
      eats: (await app.ask(targets.get, { params: { date: TODAY } })).base?.energy,
    }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the setup of a new person', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leads from the welcome to the first day, with a plan of their own', async ({
    page,
    starts,
    answers,
    heavyWorker,
    kept,
  }) => {
    await starts()
    await answers(heavyWorker)
    expect(page.text()).toContain(
      'Your day 3,130 kcal a day Protein 140 g Carbs 485 g Fat 70 g 80.0 kg around 10 August',
    )
    await page.tap('Why this number')
    expect(page.sheet(), 'the work of a heavy day is the least sure').toBe(
      'Why this number You burn about 3,250 to 4,250 kcal a day, 1,980 kcal of it at rest. ' +
        'First estimate 0 of 7 days, 0 of 4 weigh-ins Going for 0.47 kg a week takes 630 kcal off. Read more',
    )
    await page.tap('Close')
    await page.tap('Open my diary')
    expect(await kept()).toEqual({
      facts: ['male', 2001, 184, 'heavy', 0],
      isDone: true,
      weights: [`${TODAY} 95`],
      goal: ['lose', 'normal', 80, -0.47],
      eats: 3130,
    })
    await page.open('/')
    expect(page.text()).toContain('3,130 kcal left Protein 0 of 140 g Carbs 0 of 485 g Fat 0 of 70 g')
    expect(page.text()).toContain('Weight 95.0 kg')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes any pace, and says where one goes too far', async ({ page, starts, answers, heavyWorker, kept }) => {
    await starts()
    await answers(heavyWorker)
    await page.tap('Easy')
    expect(page.text()).toContain('Your day 3,440 kcal a day')
    expect(page.text()).toContain('around 14 March 2028')
    await page.tap('Fast')
    expect(page.text()).toContain('Your day 2,800 kcal a day')
    await page.tap('Custom')
    expect(page.text(), 'it begins with the pace before').toContain('A week 0.71 kg Reached 26 May A day 2800 kcal')
    await page.type('A week', '3')
    expect(page.text()).toContain('At most 2.19 kg: that is 800 kcal a day')
    await page.tap('Open my diary')
    expect(await kept(), 'which cannot be saved').toMatchObject({ goal: null, isDone: false })
    await page.type('A week', '1')
    expect(page.text(), 'fifteen weeks for fifteen kilos').toContain('A week 1 kg Reached 13 April A day 2410 kcal')
    expect(page.text(), 'which goes, with a warning').toContain('More than 1 % of your weight a week')
    await page.tap('Open my diary')
    expect(await kept()).toMatchObject({ goal: ['lose', 'custom', 80, -1], eats: 2410 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks again for what cannot be', async ({ page, starts, answers, heavyWorker }) => {
    const refuses = async (question: string, wrong: Record<string, string>): Promise<void> => {
      for (const [typed, answer] of Object.entries(wrong)) {
        await page.type(question, typed)
        await page.tap('Continue')
        expect.soft(page.text(), typed).toContain(answer)
        expect.soft(page.value(question), `${typed} stays to be put right`).toBe(typed)
      }
    }
    await starts()
    await page.tap('Continue')
    expect(page.text(), 'nothing is chosen yet').toContain('What is your sex?')
    await page.tap('Female')
    await page.tap('Male')
    expect([page.isOn('Female'), page.isOn('Male')], 'a tap only chooses').toEqual([false, true])
    await page.tap('Continue')
    expect(page.value('When were you born?')).toBe('1996')
    await refuses('When were you born?', { '1925': 'Between 1926 and 2013', '2014': 'Between 1926 and 2013' })
    await answers(heavyWorker.slice(1, 2))
    await refuses('How tall are you?', { '99': 'Between 100 and 250 cm', '251': 'Between 100 and 250 cm' })
    await answers(heavyWorker.slice(2, 3))
    await refuses('What do you weigh?', { '29': 'Between 30 and 300 kg', '301': 'Between 30 and 300 kg' })
    await answers(heavyWorker.slice(3, 7))
    expect(page.value('What weight do you want to reach?')).toBe('88')
    await refuses('What weight do you want to reach?', {
      '94.8': 'At most 94.5 kg',
      '62': 'At least 62.7 kg for your height',
      '600': 'Between 30 and 300 kg',
    })
    await page.tap('Back')
    await page.tap('Gain weight')
    await page.tap('Continue')
    expect(page.value('What weight do you want to reach?'), 'above the weight of today').toBe('100')
    await refuses('What weight do you want to reach?', { '95.2': 'At least 95.5 kg' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes a number from its ruler, which goes no further than what may be typed', async ({
    page,
    starts,
    answers,
    heavyWorker,
  }) => {
    const pull = (to: number): void => {
      const ruler = document.querySelector('[data-ruler] > div')
      if (!ruler) throw new Error('there is no ruler')
      ruler.scrollLeft = to
      ruler.dispatchEvent(new Event('scroll'))
    }
    await starts()
    await answers(heavyWorker.slice(0, 7))
    pull(100_000)
    await expect.poll(() => page.value('What weight do you want to reach?')).toBe('94.5')
    pull(0)
    await expect.poll(() => page.value('What weight do you want to reach?')).toBe('63')
    await page.tap('Continue')
    expect(page.text()).toContain('63.0 kg around')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back without forgetting, and asks for no weight of who holds it', async ({
    page,
    starts,
    answers,
    heavyWorker,
    kept,
  }) => {
    await starts()
    await page.tap('Other')
    expect(page.text()).toContain('Formula Average Male Female')
    await page.tap('Continue')
    await answers([...heavyWorker.slice(1, 5), ['How many days a week do you train?', '3']])
    await answers(heavyWorker.slice(6, 7))
    for (let step = 0; step < 5; step++) await page.tap('Back')
    expect(page.value('How tall are you?')).toBe('184')
    for (let step = 0; step < 3; step++) await page.tap('Continue')
    await page.tap('0')
    expect(page.text(), 'no training adds nothing').toMatch(/7 Continue$/)
    await page.tap('3')
    expect(page.text()).toMatch(/7 \+ \d+ kcal a day Continue$/)
    await page.tap('Continue')
    expect(page.isOn('Lose weight')).toBe(true)
    await page.tap('Hold my weight')
    await page.tap('Continue')
    expect(page.text(), 'and there is no pace').toBe(
      'Skip Your day 3,720 kcal a day Protein 130 g Carbs 610 g Fat 85 g Open my diary',
    )
    await page.tap('Open my diary')
    expect(await kept()).toMatchObject({
      facts: ['other', 2001, 184, 'heavy', 3],
      goal: ['maintain', null, null, null],
      eats: 3720,
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offers no less weight to a child', async ({ page, starts, answers }) => {
    await starts()
    await answers([
      ['What is your sex?', 'Female'],
      ['When were you born?', '2010'],
      ['How tall are you?', '165'],
      ['What do you weigh?', '70'],
      ['What is a normal day like?', 'Mostly sitting'],
      ['How many days a week do you train?', '0'],
    ])
    expect(page.text()).toContain(
      'What do you want? Hold my weight Gain weight Losing weight is not offered under 18. Continue',
    )
    for (let step = 0; step < 5; step++) await page.tap('Back')
    await answers([
      ['When were you born?', '1990'],
      ['How tall are you?', '165'],
      ['What do you weigh?', '50'],
    ])
    await page.tap('Continue')
    await page.tap('Continue')
    expect(page.text(), 'and none to who is light already').toContain('Losing weight is not offered at this weight.')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is in feet and pounds on an American phone', async ({ page, starts, kept }) => {
    await starts('en-US')
    await page.tap('Female')
    await page.tap('Continue')
    await page.type('When were you born?', '1966')
    await page.tap('Continue')
    await page.tap('cm, kg')
    await page.type('How tall are you?', '182')
    await page.tap('ft, lb')
    const feet = [page.value('How tall are you?, ft'), page.value('How tall are you?, in')]
    expect(feet, 'and no 5 ft 12').toEqual(['6', '0'])
    await page.type('How tall are you?, ft', '3')
    await page.type('How tall are you?, in', '1')
    await page.tap('Continue')
    expect(page.text()).toContain('Between 3 ft 3 and 8 ft 2')
    await page.type('How tall are you?, ft', '5')
    await page.type('How tall are you?, in', '1')
    await page.tap('Continue')
    await page.type('What do you weigh?', '60')
    await page.tap('Continue')
    expect(page.text()).toContain('Between 66 and 661 lb')
    await page.type('What do you weigh?', '140')
    await page.tap('Continue')
    await page.tap('Mostly sitting')
    await page.tap('Continue')
    await page.tap('0')
    await page.tap('Continue')
    await page.tap('Lose weight')
    await page.tap('Continue')
    await page.type('What weight do you want to reach?', '90')
    await page.tap('Continue')
    expect(page.text()).toContain('At least 98 lb for your height')
    await page.type('What weight do you want to reach?', '125')
    await page.tap('Continue')
    await page.tap('Fast')
    expect(page.text(), 'a pound a week').toContain(
      'Your day 1,070 kcal a day Protein 75 g Carbs 105 g Fat 40 g 125.0 lb around 7 April',
    )
    await page.tap('Open my diary')
    const { facts, weights, goal } = await kept()
    expect([facts, weights]).toEqual([['female', 1966, 155, 'sitting', 0], [`${TODAY} 63.5`]])
    expect(goal).toEqual(['lose', 'fast', expect.closeTo(56.7, 1), expect.closeTo(-0.476, 3)])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('speaks French with a French phone', async ({ app, page, kept }) => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('fr-FR')
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-FR', 'en'])
    await page.open('/welcome')
    expect(page.text()).toBe("Passer Gramiette Sache ce que tu dépenses. English Français Commencer J'ai un export")
    await page.tap('Commencer')
    await page.tap('Homme')
    for (let step = 0; step < 4; step++) await page.tap('Continuer')
    await page.tap('Assis et debout')
    await page.tap('Continuer')
    await page.tap('Continuer')
    await page.tap('Prendre du poids')
    await page.tap('Continuer')
    await page.tap('Continuer')
    expect(page.text()).toContain('Ta journée 2 820 kcal par jour Protéines 120 g Glucides 440 g Lipides 65 g')
    expect(page.text()).toContain('74,0 kg vers le 8 septembre')
    await page.tap('Ouvrir mon journal')
    expect(await kept()).toMatchObject({ facts: ['male', 1996, 170, 'mixed', 3], eats: 2820 })
    expect((await app.ask(profile.get, {})).item).toMatchObject({ locale: 'fr', unitSystem: 'metric' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins with an export', async ({ app, page }) => {
    await newcomer(app, { displayName: 'Ada' })
    const { text: saved } = await app.file(dataFiles.export, {})
    await app.ask(profile.change, { body: { displayName: '' } })
    const restarts = vi.spyOn(window.location, 'replace').mockReturnValue()
    await page.open('/welcome')
    await page.tap('I have an export')
    await page.give(new File([saved], 'gramiette.json', { type: 'application/json' }))
    await expect.poll(page.text, { timeout: 3000 }).toContain('Restored')
    expect((await app.ask(profile.get, {})).item.displayName).toBe('Ada')
    await expect.poll(() => restarts.mock.calls, { timeout: 2000 }).toEqual([['/']])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be left out', async ({ page, kept }) => {
    await page.open('/welcome')
    expect(page.text()).toBe('Skip Gramiette Know what you burn. English Français Start I have an export')
    await page.tap('Skip')
    expect(await kept()).toEqual({
      facts: [null, null, null, null, null],
      isDone: true,
      weights: [],
      goal: null,
      eats: undefined,
    })
  })
})
