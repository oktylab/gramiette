import { describe, expect, it } from 'vitest'
import { accessFindings } from '../../../../tooling/access/steps/accessFindings'
import { accessReport } from '../../../../tooling/access/steps/accessReport'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('accessFindings', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells one fault once for all its pages, with the element and what to do', async () => {
    const page = (day: number): string => `<h1>Day ${day}</h1><p class="row on"><button class="add"></button></p>`
    const pages = [1, 2, 3, 4, 5].map((day) => [`en /day/${day}`, page(day)] as const)
    expect(accessReport(await accessFindings(new Map(pages)))).toBe(
      [
        'button-name: Buttons must have discernible text',
        '  button.add in p.row in main',
        '  <button class="add">',
        '  to do: Element does not have inner text that is visible to screen readers, or: aria-label attribute does not exist or is empty',
        '  on en /day/1 | en /day/2 | en /day/3 | en /day/4 | and 1 more',
      ].join('\n'),
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells two faults apart by the element they are on', async () => {
    const findings = await accessFindings(
      new Map([['en /a', '<h1>A</h1><button class="a"></button><a href="/b"></a>']]),
    )
    expect(findings.map(({ rule, place }) => `${rule} ${place}`)).toEqual([
      'button-name button.a in main',
      'link-name a in main',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('reads the pages in English, and asks a part of a page for no h1', async () => {
    const pages = [
      ['en /add#recent', '<p>Rice</p>'],
      ['fr /add', '<button></button>'],
      ['en /add', ''],
    ] as const
    expect(await accessFindings(new Map(pages))).toEqual([])
  })
})
