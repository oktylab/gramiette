import { describe, expect } from 'vitest'
import { foods } from '@/contracts/foods'
import { profile } from '@/contracts/profile'
import { readTable } from '../../../tooling/build/foodFiles'
import { it as base } from '../../plugins/it'
import { stored } from '../../plugins/person'

/** `find(q)`: the foods a search lists, the best one first */
const it = base.extend(
  'find',
  ({ app }) =>
    async (q: string) =>
      (await app.ask(foods.list, { query: { q } })).items,
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('list, in the tables the app ships', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One test for both languages: the tables take a second to read and to store.
  it('starts with the plain food of the table in the language of the person', async ({ app, find }) => {
    const measured = readTable('usda').filter(({ attribution }) => attribution.endsWith(' Foundation'))
    const all = [...readTable('ciqual'), ...measured]
    // one statement of the database holds no more than so many values
    for (let i = 0; i < all.length; i += 500) await stored(...all.slice(i, i + 500))

    await app.ask(profile.change, { body: { locale: 'fr' } })
    for (const q of 'pomme riz lait poulet oeuf banane carotte lentille saumon brocoli'.split(' ')) {
      const [food] = await find(q)
      expect(food?.source, q).toBe('ciqual')
      expect(food?.names.fr, q).not.toMatch(/poudre|déshydraté|nourrisson|infantile|jaune|jus|farine|préemballé/i)
    }
    const meant: [string, RegExp][] = [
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
    ]
    for (const [q, name] of meant) expect((await find(q))[0]?.names.fr, q).toMatch(name)

    for (const q of ['lentilles', 'blanc de poulet', 'haricots', 'pois chiches'])
      for (const food of (await find(q)).slice(0, 3)) expect(food.names.fr, q).toMatch(/\w/)

    const pasta = (await find('pates')).slice(0, 8).map(({ names }) => names.fr)
    expect(pasta, 'dry pasta is no odd form').toContainEqual(expect.stringMatching(/^pâtes sèches/i))

    await app.ask(profile.change, { body: { locale: 'en' } })
    for (const q of ['apple', 'rice', 'milk', 'chicken', 'egg', 'banana', 'broccoli'])
      expect((await find(q))[0]?.source, q).toBe('usda')
  })
})
