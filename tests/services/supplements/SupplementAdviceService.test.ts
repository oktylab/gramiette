import { describe, expect, it } from 'vitest'
import { bodyWeights } from '@/contracts/bodyWeights'
import { diary } from '@/contracts/diary'
import { intakes } from '@/contracts/intakes'
import { stack } from '@/contracts/stack'
import { type GuideEntry, type SupplementAdvice, supplementGuide } from '@/contracts/supplementGuide'
import { supplements } from '@/contracts/supplements'
import { ProfileService } from '@/services/profile/ProfileService'
import { plain } from '../../builders/foods'
import { nutrientLine, typedIn } from '../../builders/supplements'
import { openApp } from '../../support/openApp'
import { eaten, owner, stored } from '../../support/person'

const DATE = '2026-10-06'
const LONGEST_LINE = 60

describe('SupplementAdviceService', () => {
  const app = openApp()

  async function is(facts: object): Promise<void> {
    const { scope, user } = await owner()
    await scope.use(ProfileService).change(user.id, { locale: 'en', birthYear: 1994, ...facts })
  }

  async function made(name: string, ...lines: Parameters<typeof typedIn>[1]): Promise<string> {
    return (await app.ask(supplements.save, { body: typedIn(name, lines) })).supplement.id
  }

  const caffeine = (mg: number): Promise<string> => made(`Caffeine ${mg}`, nutrientLine('caffeine', mg))
  const about = (id: string, query: object = {}): Promise<SupplementAdvice> =>
    app.ask(supplementGuide.get, { params: { id }, query: { date: DATE, ...query } })
  const take = (supplementId: string, more: object = {}): Promise<unknown> =>
    app.ask(intakes.save, { body: { supplementId, servings: 1, date: DATE, ...more } })

  describe('the guide', () => {
    async function entry(id: string): Promise<GuideEntry | undefined> {
      const { items } = await app.ask(supplementGuide.list, { query: { date: DATE } })
      expect(items).toHaveLength(24)
      return items.find((item) => item.id === id)
    }

    it('gives the dose per kg until a weight is known', async () => {
      await is({})
      expect((await entry('caffeine'))?.dose).toMatchObject({ min: 2, max: 3, perKg: true })
      await app.ask(bodyWeights.save, { body: { date: '2026-10-01', weightKg: 60 } })
      expect((await entry('caffeine'))?.dose).toMatchObject({ min: 120, max: 180, perKg: false })
    })

    it.each([
      [{ birthYear: 2010 }, 'Under 18'],
      [{ lifeStage: 'pregnant2' }, 'Pregnant'],
    ])('tells someone who has to ask first to do that, instead of a dose: %j', async (facts, words) => {
      await is(facts)
      const creatine = await entry('creatine')
      expect(creatine?.dose).toBeNull()
      expect(creatine?.cautions.at(-1)?.text).toContain(words)
    })

    it('speaks French', async () => {
      await is({ locale: 'fr' })
      expect(await entry('creatine')).toMatchObject({
        name: 'Créatine',
        timing: 'N’importe quand, tous les jours',
      })
    })

    it('needs a real date', async () => {
      expect(await app.refusal(supplementGuide.list, {})).toBe('invalid_input')
      expect(await app.refusal(supplementGuide.list, { query: { date: 'today' } })).toBe('invalid_input')
    })
  })

  describe('about one product', () => {
    it('answers in the language of the person', async () => {
      await is({})
      const id = await caffeine(200)
      expect((await about(id)).items[0]).toMatchObject({ id: 'caffeine', name: 'Caffeine', wiki: 'caffeine' })
      await is({ locale: 'fr' })
      expect((await about(id)).items[0]?.name).toBe('Caféine')
    })

    it('has nothing to say about a product the guide does not know', async () => {
      const dust = await made('Moon dust', { name: 'Moon dust', amount: 1, unit: 'mg', amountBasis: 'ingredient' })
      expect(await about(dust)).toEqual({ items: [], warnings: [] })
    })

    it('refuses an unknown product, and servings or a time that make no sense', async () => {
      const id = await caffeine(200)
      const refused = (params: { id: string }, query = {}): Promise<string> =>
        app.refusal(supplementGuide.get, { params, query: { date: DATE, ...query } })
      expect(await refused({ id: crypto.randomUUID() })).toBe('not_found')
      expect(await refused({ id: 'nonsense' })).toBe('not_found')
      expect(await refused({ id }, { servings: '0' })).toBe('invalid_input')
      expect(await refused({ id }, { at: 'noon' })).toBe('invalid_input')
    })

    it('looks at the day without changing it', async () => {
      await about(await caffeine(200), { servings: 3 })
      expect((await app.ask(diary.day, { params: { date: DATE } })).supplementIntakes).toEqual([])
    })
  })

  describe('warnings before a dose', () => {
    const kinds = async (id: string, query: object = {}): Promise<string[]> =>
      (await about(id, query)).warnings.map(({ kind }) => kind)

    it('get louder as the day fills up with caffeine', async () => {
      await is({})
      const id = await caffeine(200)
      expect(await kinds(id)).toEqual([])
      expect(await kinds(id, { servings: 2 })).toEqual(['over_single_dose'])
      await take(id, { servings: 2 })
      expect(await kinds(id)).toEqual(['over_daily_limit'])
    })

    it('say in words what the food, the other supplements and the dose come to', async () => {
      await is({})
      const [coffee = ''] = await stored(plain('1', 'Coffee', 2, { nutrients: { energy: 2, caffeine: 200 } }))
      await eaten(coffee, { date: DATE })
      await take(await caffeine(100))
      expect((await about(await caffeine(150))).warnings).toEqual([
        {
          kind: 'over_daily_limit',
          level: 'care',
          text: 'Caffeine: 450 mg with this dose. The limit is 400 mg.',
          wiki: 'caffeine',
          nutrient: 'caffeine',
          amount: 450,
          limit: 400,
          unit: 'mg',
          with: null,
        },
      ])
    })

    it('speak French, and of retinol where the limit is for that alone', async () => {
      await is({ locale: 'fr' })
      const textsOf = async (id: string): Promise<string[]> => (await about(id)).warnings.map(({ text }) => text)
      expect(await textsOf(await caffeine(300))).toEqual(['Caféine : 300 mg d’un coup. Limite : 200 mg.'])
      await is({})
      const form = { name: 'Vitamin A', form: 'as retinyl palmitate', unit: 'µg' }
      expect(await textsOf(await made('A', nutrientLine('vitamin_a', 4000, form)))).toEqual([
        'Retinol: 4,000 µg with this dose. The limit is 3,000 µg.',
      ])
    })

    it.each(['en', 'fr'])('fit on a phone: %s', async (locale) => {
      await is({ locale })
      for (const code of ['caffeine', 'magnesium']) {
        const { warnings } = await about(await made(code, nutrientLine(code, 1234)))
        expect(warnings.length).toBeGreaterThan(0)
        for (const { text } of warnings) expect(text.length, text).toBeLessThanOrEqual(LONGEST_LINE)
      }
    })

    it('go by the lower limit in pregnancy, with no dose then', async () => {
      await is({ lifeStage: 'pregnant2' })
      const { items, warnings } = await about(await caffeine(200), { servings: 1.5 })
      expect(warnings.find(({ kind }) => kind === 'over_daily_limit')).toMatchObject({ amount: 300, limit: 200 })
      expect(items[0]?.dose).toBeNull()
    })

    it.each([
      ['as nicotinic acid', ['over_daily_limit']],
      ['as niacinamide', []],
      [null, []],
    ])('limit niacin by the form the label states: %s', async (form, expected) => {
      await is({})
      expect(await kinds(await made('B3', nutrientLine('vitamin_b3', 50, { name: 'Vitamin B3', form })))).toEqual(
        expected,
      )
    })

    it('name the form of niacin that is over its limit', async () => {
      await is({})
      const lines = [
        nutrientLine('vitamin_b3', 1000, { name: 'Nicotinamide' }),
        nutrientLine('vitamin_b3', 20, { name: 'Nicotinic acid' }),
      ]
      const textsOf = async (id: string): Promise<string[]> => (await about(id)).warnings.map(({ text }) => text)
      const id = await made('Two forms', ...lines)
      expect(await textsOf(id)).toEqual([
        'Nicotinamide: 1,000 mg with this dose. The limit is 900 mg.',
        'Nicotinic acid: 20 mg with this dose. The limit is 10 mg.',
      ])
      await is({ settings: { nutrientSystem: 'dri' } })
      expect(await textsOf(id)).toEqual(['Niacin: 1,020 mg with this dose. The limit is 35 mg.'])
    })

    it('go by the table the person chose', async () => {
      await is({})
      const magnesium = await made('Magnesium 300', nutrientLine('magnesium', 300))
      expect(await kinds(magnesium)).toEqual(['over_daily_limit'])
      await is({ settings: { nutrientSystem: 'dri' } })
      expect(await kinds(magnesium)).toEqual([])
    })

    it('see iron taken near calcium, and not five hours later', async () => {
      await take(await made('Calcium 500', nutrientLine('calcium', 500)), { takenAt: `${DATE}T08:00:00Z` })
      const iron = await made('Iron 14', nutrientLine('iron', 14))
      expect((await about(iron, { at: `${DATE}T09:00:00Z` })).warnings).toMatchObject([
        { kind: 'interaction', level: 'tip', with: 'Calcium 500', wiki: 'iron' },
      ])
      expect(await kinds(iron, { at: `${DATE}T13:00:00Z` })).toEqual([])
    })

    it('see calcium that is planned for later that day', async () => {
      const supplementId = await made('Calcium 500', nutrientLine('calcium', 500))
      await app.ask(stack.save, { body: { supplementId, schedule: { times: ['12:00'], days: [], servings: 1 } } })
      expect(await kinds(await made('Iron 14', nutrientLine('iron', 14)))).toEqual(['interaction'])
    })

    it('put what can do harm before a tip', async () => {
      await take(await made('Calcium 500', nutrientLine('calcium', 500)))
      const herbs = ['Synephrine', 'Rhodiola'].map((name) => ({
        name,
        amount: 1,
        unit: 'mg',
        amountBasis: 'ingredient' as const,
      }))
      await take(await made('Shred', ...herbs))
      const both = await made('Mine', nutrientLine('iron', 14), nutrientLine('caffeine', 100))
      expect((await about(both)).warnings.map(({ level }) => level)).toEqual(['care', 'tip'])
    })
  })
})
