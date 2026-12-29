import { describe, expect, it } from 'vitest'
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
    const router = {
      back: () => stub.step(-1),
      replace: (path: string) => history.replaceState(null, '', path),
    }
    pageHistory.follow(stub.browser)

    goBack(router, '/library')
    // in the place of the page, and it slides as a step back does
    expect([pageHistory.index, pageHistory.last]).toEqual([0, { kind: 'pop', path: '/library' }])

    history.pushState(null, '', '/checkin')
    goBack(router)
    expect([pageHistory.index, pageHistory.last]).toEqual([0, { kind: 'pop', path: '/library' }])
  })
})
