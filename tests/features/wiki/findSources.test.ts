import { describe, expect, it } from 'vitest'
import { findSources } from '@/features/wiki/findSources'
import { wikiRef } from '../../builders/wiki'

const refs = {
  old: wikiRef({ authors: 'Smith J', year: 2005, title: 'Iron in runners' }),
  young: wikiRef({ authors: 'Smith J', year: 2021, title: 'Iron and age' }),
  sameYear: wikiRef({ authors: 'Müller A', year: 2021, finding: 'Less iron is lost.' }),
}
const found = (search: string): string[] => findSources(refs, search).map(([key]) => key)

describe('the search through the papers', () => {
  it('shows all of them at first, newest on top and those of one year by their authors', () => {
    expect(found('')).toEqual(['sameYear', 'young', 'old'])
  })

  it('looks at the title, the authors, the year and the finding', () => {
    expect(found('iron 2021')).toEqual(['sameYear', 'young'])
    expect(found('smith runners')).toEqual(['old'])
    expect(found('zinc')).toEqual([])
  })

  it('does without accents', () => {
    expect(found('muller')).toEqual(['sameYear'])
  })
})
