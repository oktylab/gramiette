import { expect, it } from 'vitest'
import { foods, type LoggedFood } from '@/contracts/foods'
import { ProfileService } from '@/services/profile/ProfileService'
import { readTable } from '../../../tooling/build/foodFiles'
import { openApp } from '../../support/openApp'
import { owner, stored } from '../../support/person'

const app = openApp()

async function bothTables(locale: 'en' | 'fr'): Promise<void> {
  const measured = readTable('usda').filter(({ attribution }) => attribution.endsWith(' Foundation'))
  const all = [...readTable('ciqual'), ...measured]
  // one statement of the database holds no more than so many values
  for (let i = 0; i < all.length; i += 500) await stored(...all.slice(i, i + 500))
  const { scope, user } = await owner()
  await scope.use(ProfileService).change(user.id, { locale })
}

async function find(q: string): Promise<LoggedFood[]> {
  return (await app.ask(foods.list, { query: { q } })).items
}

it('starts in French with the plain food of the French table', { timeout: 60_000 }, async () => {
  await bothTables('fr')
  const first = async (q: string): Promise<LoggedFood | undefined> => (await find(q))[0]

  for (const q of 'pomme riz lait poulet oeuf banane carotte lentille saumon brocoli'.split(' ')) {
    const food = await first(q)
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
  for (const [q, name] of meant) expect((await first(q))?.names.fr, q).toMatch(name)

  for (const q of ['lentilles', 'blanc de poulet', 'haricots', 'pois chiches'])
    for (const food of (await find(q)).slice(0, 3)) expect(food.names.fr, q).toBeDefined()

  const pasta = (await find('pates')).slice(0, 8).map(({ names }) => names.fr)
  expect(pasta, 'dry pasta is no odd form').toContainEqual(expect.stringMatching(/^pâtes sèches/i))
})

it('starts in English with the American table', { timeout: 60_000 }, async () => {
  await bothTables('en')
  for (const q of ['apple', 'rice', 'milk', 'chicken', 'egg', 'banana', 'broccoli'])
    expect((await find(q))[0]?.source, q).toBe('usda')
})
