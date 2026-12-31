import { describe, expect, it as base } from 'vitest'
import { NavigationPageHistory } from '@/frontend/services/navigation/NavigationPageHistory'
import { StubbedHistory } from '../../../plugins/stubs/history'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('openedOn', () => (path: string) => {
  const stub = new StubbedHistory(path)
  const pages = new NavigationPageHistory()
  pages.follow(stub.browser)
  return { pages, stub, history: stub.browser.history }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('PageHistory, the pages behind this one', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lie on the tab they were opened from, and on none when the app was opened there', ({ openedOn }) => {
    const { pages, history } = openedOn('/settings/data')
    expect(pages.rootBehind()).toBeNull()
    history.pushState(null, '', '/progress')
    history.pushState(null, '', '/settings/plan')
    history.pushState(null, '', '/settings/how')
    expect(pages.rootBehind()).toBe('/progress')
    history.replaceState(null, '', '/you')
    expect(pages.rootBehind()).toBe('/you')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are numbered, and each keeps its path and its scroll', ({ openedOn }) => {
    const { pages, stub, history } = openedOn('/library')
    expect([pages.index, pages.canGoBack(), pages.backPath('/')]).toEqual([0, false, '/'])
    pages.rememberScroll(1260)
    history.pushState(null, '', '/library/recipe?id=4')
    expect([pages.index, pages.canGoBack(), pages.backPath('/')]).toEqual([1, true, '/library'])
    expect(pages.last).toEqual({ kind: 'push', path: '/library/recipe' })

    let told = 0
    pages.moves.subscribe(() => told++)
    stub.step(-1)
    expect({ from: pages.previousIndex, to: pages.index, ...pages.last }).toEqual({
      from: 1,
      to: 0,
      kind: 'pop',
      path: '/library',
    })
    expect([pages.scrollAt(0), told]).toEqual([1260, 1])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keep their number, and what Next stored, when a page writes its own address', ({ openedOn }) => {
    const { pages, history } = openedOn('/')
    history.pushState({ __NA: true }, '', '/progress/weight')
    history.replaceState({ __NA: true, scroll: false }, '', '/progress/weight?range=90')
    expect(history.state).toMatchObject({ __NA: true, scroll: false })
    expect(pages.index).toBe(1)
    expect(pages.last, 'still the way it was opened').toEqual({ kind: 'push', path: '/progress/weight' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are right even when Next writes a step back before the browser tells about it', ({ openedOn }) => {
    const { pages, stub, history } = openedOn('/')
    history.pushState(null, '', '/food/add')
    const steps: string[] = []
    pages.moves.subscribe(() => steps.push(pages.last.path))
    stub.stepQuietly(-1)
    history.replaceState({ __NA: true }, '')
    expect([pages.index, pages.last.kind]).toEqual([0, 'pop'])
    stub.step(0)
    expect(steps).toEqual(['/'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('may be none: a step back from a page that was opened directly still slides out', ({ openedOn }) => {
    const { pages, history } = openedOn('/library/recipe')
    pages.expectBack()
    history.replaceState(null, '', '/library')
    expect(pages.last).toEqual({ kind: 'pop', path: '/library' })
    history.replaceState(null, '', '/body')
    expect(pages.last.kind, 'only once').toBe('replace')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lose what lay ahead when another page is opened', ({ openedOn }) => {
    const { pages, stub, history } = openedOn('/')
    for (const path of ['/library', '/library/meal', '/library/meal/edit']) history.pushState(null, '', path)
    pages.rememberScroll(300)
    stub.step(-2)
    history.pushState(null, '', '/body')
    expect([0, 1, 2, 3].map((index) => pages.pathAt(index))).toEqual(['/', '/library', '/body', undefined])
    expect(pages.scrollAt(pages.index)).toBe(0)
  })
})
