import type { WikiPage, WikiRef } from '@/contracts/wiki'

export function wikiPage(over: Partial<WikiPage>): WikiPage {
  return {
    slug: 'iron',
    title: 'Iron',
    summary: 'What it does',
    group: 'micros',
    updated: '2026-01-01',
    body: '',
    ...over,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wikiRef(over: Partial<WikiRef>): WikiRef {
  return {
    authors: 'Smith J',
    title: 'A paper',
    journal: 'Nutrients',
    year: 2020,
    url: 'https://example.org/paper',
    pdf: null,
    type: 'review',
    read: 'full',
    finding: '',
    ...over,
  }
}
