// Picking another meal on Add wrote the address with Next's own state in it. Next takes such a write for its
// own and tells nobody, so the menu closed and nothing changed.
import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { openPage, setQuery } from '@/page/address/address'
import { pageHistory } from '@/page/gestures/pages/PageHistory'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('setQuery, the address of a screen', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes only what was asked, and never passes on the state Next put there', () => {
    const replaceState = vi.fn()
    vi.stubGlobal('window', {
      location: { href: 'https://app.test/add?date=2026-01-02&meal=breakfast&way=describe' },
      history: { state: { __NA: true }, replaceState },
    })
    setQuery({ meal: 'lunch', way: null })
    expect(replaceState).toHaveBeenCalledExactlyOnceWith(
      null,
      '',
      new URL('https://app.test/add?date=2026-01-02&meal=lunch'),
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is written in one place', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(
      (f) => /\.tsx?$/.test(f) && !/page\/(address\/address|gestures\/pages\/PageHistory)\.ts$/.test(f),
    )
    expect(files.length).toBeGreaterThan(100)
    expect(files.filter((f) => /history\.(replace|push)State\(/.test(readFileSync(`src/${f}`, 'utf8')))).toEqual([])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('openPage', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('tells the new address in the same step, so that the page is there with the next frame', () => {
    const pushState = vi.fn()
    vi.stubGlobal('window', { history: { pushState } })
    const steps: string[] = []
    pushState.mockImplementation(() => steps.push('written'))
    onTestFinished(pageHistory.changes.subscribe(() => steps.push('told')))
    openPage('/wiki/protein')
    expect(pushState).toHaveBeenCalledExactlyOnceWith(null, '', '/wiki/protein')
    expect(steps).toEqual(['written', 'told'])
  })
})
