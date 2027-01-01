import { describe, expect, it as base } from 'vitest'
import { foods, type LoggedFood } from '@/shared/schemas/foods/foods'
import { profile } from '@/shared/schemas/profile/profile'
import { readTable } from '../../../tooling/foods/readers/tableFiles'
import { app } from '../../plugins/app'
import { stored } from '../../plugins/person'
import { phoneWith } from '../../plugins/rawRows'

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
  .extend('search', ({ app }) => async (locale: 'en' | 'fr', q: string): Promise<LoggedFood[]> => {
    await app.ask(profile.change, { body: { locale } })
    return (await app.ask(foods.list, { query: { q } })).items
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the search in the tables the app ships', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows what a French person means, and answers in French', async ({ search }) => {
    const odd = /poudre|déshydraté|nourrisson|infantile|jaune|jus|farine|préemballé/i
    for (const q of 'pomme riz lait poulet oeuf banane carotte lentille saumon brocoli'.split(' ')) {
      const [food] = await search('fr', q)
      expect.soft(food?.source, q).toBe('ciqual')
      expect.soft(food?.names.fr, `${q}, the plain one`).not.toMatch(odd)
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
    for (const [q, name] of meant) expect.soft((await search('fr', q))[0]?.names.fr, q).toMatch(name)
    for (const q of ['lentilles', 'blanc de poulet', 'haricots', 'pois chiches'])
      for (const food of (await search('fr', q)).slice(0, 3)) expect.soft(food.names.fr, q).toMatch(/\w/)
    const pasta = (await search('fr', 'pates')).slice(0, 8).map(({ names }) => names.fr)
    expect(pasta, 'dry pasta is no odd form').toContainEqual(expect.stringMatching(/^pâtes sèches/i))
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts with the American table in English', async ({ search }) => {
    for (const q of ['apple', 'rice', 'milk', 'chicken', 'egg', 'banana', 'broccoli'])
      expect.soft((await search('en', q))[0]?.source, q).toBe('usda')
  })
})
