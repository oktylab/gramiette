import { describe, expect, it, vi } from 'vitest'
import { goBack } from '@/page/gestures/pages/goBack'
import { pageHistory } from '@/page/gestures/pages/PageHistory'
import { StubbedHistory } from '../../../plugins/stubs/history'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('goBack', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // One test, because the app follows its browser once.
  it('Back goes up from a page that was opened directly, and else to the page before', () => {
    const stub = new StubbedHistory('/library/recipe')
    const { history } = stub.browser
    pageHistory.follow(stub.browser)
    vi.stubGlobal('window', { history: { ...history, back: () => stub.step(-1) } })

    goBack('/library')
    // in the place of the page, and it slides as a step back does
    expect([pageHistory.index, pageHistory.last]).toEqual([0, { kind: 'pop', path: '/library' }])

    history.pushState(null, '', '/body')
    goBack()
    expect([pageHistory.index, pageHistory.last]).toEqual([0, { kind: 'pop', path: '/library' }])
  })
})
