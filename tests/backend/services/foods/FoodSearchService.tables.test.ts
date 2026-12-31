import { describe, expect, it as base } from 'vitest'
import { foods } from '@/shared/schemas/foods/foods'
import { profile } from '@/shared/schemas/profile/profile'
import { readTable } from '../../../../tooling/foods/readers/tableFiles'
import { app } from '../../../plugins/app'
import { stored } from '../../../plugins/person'
import { phoneWith } from '../../../plugins/rawRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('app', { scope: 'file' }, async () => {
    await phoneWith(() => Promise.resolve())
    const measured = readTable('usda').filter(({ attribution }) => attribution.endsWith(' Foundation'))
    const all = [...readTable('ciqual'), ...measured]
    for (let i = 0; i < all.length; i += 500) await stored(...all.slice(i, i + 500))
    return app
  })
  .extend('french', ({ app }) => async (q: string) => {
    await app.ask(profile.change, { body: { locale: 'fr' } })
    return (await app.ask(foods.list, { query: { q } })).items
  })
  .extend('english', ({ app }) => async (q: string) => {
    await app.ask(profile.change, { body: { locale: 'en' } })
    return (await app.ask(foods.list, { query: { q } })).items
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, in the tables the app ships', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for('pomme riz lait poulet oeuf banane carotte lentille saumon brocoli'.split(' '))(
    'starts with the plain food of the French table for "%s"',
    async (q, { french }) => {
      const [food] = await french(q)
      expect(food?.source).toBe('ciqual')
      expect(food?.names.fr).not.toMatch(/poudre|déshydraté|nourrisson|infantile|jaune|jus|farine|préemballé/i)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['oeuf', /^oeuf cru/i],
    ['oeufs', /^oeuf cru/i],
    ['blanc d oeuf', /blanc/i],
    ['cafe', /prêt à boire/i],
    ['pates', /^pâtes/i],
    ['lentilles', /^lentille/i],
    ['amandes', /^amande, (?!grill)/i],
    ['pois chiches', /^pois chiche/i],
    ['haricots verts', /^haricot vert, cru/i],
    ['epinards', /^épinard, cru/i],
    ['tomate', /^tomate.*crue/i],
    ['lait en poudre', /poudre/i],
  ] as const)('knows what a French person means by "%s"', async ([q, name], { french }) => {
    expect((await french(q))[0]?.names.fr).toMatch(name)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['lentilles', 'blanc de poulet', 'haricots', 'pois chiches'])(
    'has a French name for the first three of "%s"',
    async (q, { french }) => {
      for (const food of (await french(q)).slice(0, 3)) expect(food.names.fr).toMatch(/\w/)
    },
  )

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has dry pasta among the first for "pates": it is no odd form', async ({ french }) => {
    const pasta = (await french('pates')).slice(0, 8).map(({ names }) => names.fr)
    expect(pasta).toContainEqual(expect.stringMatching(/^pâtes sèches/i))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['apple', 'rice', 'milk', 'chicken', 'egg', 'banana', 'broccoli'])(
    'starts with the American table for "%s"',
    async (q, { english }) => {
      expect((await english(q))[0]?.source).toBe('usda')
    },
  )
})
