import { describe, expect } from 'vitest'
import { profile } from '@/shared/schemas/profile/profile'
import { newcomer } from '../../../plugins/builders/planned'
import { wikiPage, wikiRef } from '../../../plugins/builders/wiki'
import { it as base } from '../../../plugins/onPages'
import { network } from '../../../plugins/stubs/network'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'iron',
    () => `Iron carries
oxygen. **Eat** it with \`raw\` [water](wiki:water) [@old; @young].

## Énergie & fer

1. Lentils
   and beans
2) Beef, *rare* [@young]

> Ask a doctor
> first [@lost].

### Tables

| Food | Iron [@old] |
|:---|---:|
| Liver | 6 mg |
| Beans \\| peas | 2 mg |

- Not with tea
- **Not with milk [@third]**
`,
  )
  .extend('wiki', { auto: true }, async ({ app, iron }) => {
    await newcomer(app)
    const pages = [
      wikiPage({ slug: 'iron', title: 'Iron', summary: 'What it does', group: 'micros', body: iron }),
      wikiPage({
        slug: 'water',
        title: 'Water',
        summary: 'How much to drink',
        group: 'food',
        body: 'Iron needs water.',
      }),
      wikiPage({ slug: 'meals', title: 'Meals', summary: 'Iron over the day', group: 'food', body: 'Three or four.' }),
    ]
    const refs = {
      old: wikiRef({
        authors: 'Smith J, Doe A',
        year: 2005,
        title: 'Runners lose iron',
        finding: 'Less than thought.',
      }),
      third: wikiRef({ authors: 'Weber K', year: 2021, title: 'Milk and meals', finding: 'Iron falls by half.' }),
      young: wikiRef({
        authors: 'Müller A',
        year: 2021,
        title: 'Iron and age',
        read: 'abstract',
        pdf: 'https://example.org/age.pdf',
      }),
    }
    const french = [wikiPage({ slug: 'iron', title: 'Énergie', summary: 'Le bilan', group: 'energy', body: 'Du fer.' })]
    return network({ '/wiki/en.json': { body: { pages, refs } }, '/wiki/fr.json': { body: { pages: french, refs } } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the wiki', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists its pages by subject, and finds one by what it says', async ({ page }) => {
    await page.open('/wiki')
    expect(page.text()).toContain('Food Water Meals Vitamins, minerals, water Iron All papers 3')
    const found = async (typed: string): Promise<string> => {
      await page.type('Search the wiki', typed)
      return page.text()
    }
    expect(await found('iron'), 'in the title, then in the summary, then in the text').toMatch(/iron Iron Meals Water$/)
    expect(await found('IRON drink'), 'every word, wherever it stands').toMatch(/IRON drink Water$/)
    expect(await found('iron sugar')).toContain('Nothing found')
    expect(await found('  '), 'nothing is typed yet').toContain('All papers')
    await found('meals')
    await page.tap('Meals')
    expect(page.text()).toContain('Food Meals Iron over the day Three or four. Updated Thu 1 Jan')
    expect(page.text(), 'which cites nothing').not.toContain('Sources')
    await page.tap('Wiki')
    await page.tap('You')
    expect(document.location.pathname).toBe('/you')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('writes a page out, numbers its papers as they come and opens each', async ({ page }) => {
    await page.open('/wiki/iron')
    const [article] = document.getElementsByTagName('article')
    const text = 'Iron carries oxygen. Eat it with raw water 1 2 .'
    const lists = 'Énergie & fer Lentils and beans Beef, rare 2 Ask a doctor first .'
    const table = 'Tables Food Iron 1 Liver 6 mg Beans | peas 2 mg Not with tea Not with milk 3'
    expect(page.text(), 'a paper nobody has is left out').toContain(`${text} ${lists} ${table}`)
    expect(page.text()).toContain('Sources Runners lose iron 1. Smith J, 2005 Iron and age 2. Müller A, 2021 Milk')
    const drawn = [...(article?.children ?? [])].map(({ tagName }) => tagName.toLowerCase())
    expect(drawn).toEqual(['p', 'h2', 'ol', 'blockquote', 'h3', 'div', 'ul'])

    await page.tap('3, Weber K 2021')
    expect(page.sheet()).toBe(
      'Milk and meals Weber K . Nutrients , 2021 Iron falls by half. review Read in full Open the paper',
    )
    await page.tap('Close')
    await page.tap('Iron and age')
    expect(page.sheet()).toContain('review Abstract only Open the paper Open the PDF')
    await page.tap('Close')
    await page.tap('water')
    expect(page.text()).toContain('Food Water How much to drink Iron needs water.')
    await page.open('/wiki/nothing')
    expect(page.text(), 'an address from an older app').toContain('Wiki Nothing found')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lists every paper, the newest first, and finds one by its author, year or finding', async ({ page }) => {
    await page.open('/wiki')
    await page.tap('All papers')
    const [old, third, young] = [
      'Runners lose iron Smith J, 2005',
      'Milk and meals Weber K, 2021',
      'Iron and age Müller A, 2021',
    ]
    expect(page.text(), 'those of one year by their authors').toContain(`${young} ${third} ${old}`)
    const found = async (typed: string): Promise<string[]> => {
      await page.type('Search', typed)
      return [old, third, young].filter((one) => page.text().includes(one))
    }
    expect(await found('muller'), 'without its accent').toEqual([young])
    expect(await found('iron 2021')).toEqual([third, young])
    expect(await found('smith runners')).toEqual([old])
    expect(await found('zinc')).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is in the language of the person', async ({ app, page }) => {
    await app.ask(profile.change, { body: { locale: 'fr' } })
    await page.open('/wiki')
    await page.type('Chercher dans le wiki', 'energie')
    await page.tap('Énergie')
    expect(page.text()).toContain('Énergie et poids Énergie Le bilan Du fer. Mis à jour le jeu. 1 janv.')
  })
})
