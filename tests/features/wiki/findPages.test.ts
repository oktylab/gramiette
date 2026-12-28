import { describe, expect, it } from 'vitest'
import { findPages } from '@/features/wiki/findPages'
import { wikiPage } from '../../builders/wiki'

const pages = [
  wikiPage({ slug: 'in-text', title: 'Water', summary: 'How much to drink', body: 'Protein needs water.' }),
  wikiPage({ slug: 'in-summary', title: 'Meals', summary: 'Protein over the day', body: 'Three or four.' }),
  wikiPage({ slug: 'in-title', title: 'Protein', summary: 'How much', body: 'Per kilo.' }),
  wikiPage({ slug: 'french', title: 'Énergie', summary: 'Le bilan', body: '' }),
]
const found = (search: string): string[] | undefined => findPages(pages, search)?.map(({ slug }) => slug)

describe('the search through the wiki', () => {
  it('has nothing to say before a word is typed', () => {
    expect(findPages(pages, '  ')).toBeNull()
  })

  it('puts a word in the title over one in the summary, and that over one in the text', () => {
    expect(found('protein')).toEqual(['in-title', 'in-summary', 'in-text'])
  })

  it('wants every word, wherever it stands', () => {
    expect(found('protein drink')).toEqual(['in-text'])
    expect(found('protein sugar')).toEqual([])
  })

  it('does without accents and capitals', () => {
    expect(found('ENERGIE')).toEqual(['french'])
  })
})
