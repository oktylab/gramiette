import { QueryClientProvider, queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { Activity, act, createElement as draw, type FunctionComponent, type ReactElement } from 'react'
import 'react-dom/client'
import { describe, expect, it as base, vi } from 'vitest'
import { translator } from '@/shared/i18n/language/translator'
import { UiWaiting } from '@/frontend/components/ui/wait/UiWaiting'
import { AppContext } from '@/frontend/hooks/app/useApp'
import { queryClient } from '@/frontend/queries/queryClient'
import { ApiError } from '@/frontend/services/api/ApiError'
import { formatOf } from '../../../../plugins/builders/formats'
import { userOf } from '../../../../plugins/builders/users'
import { type StubbedDom, stubDom } from '../../../../plugins/stubs/dom'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Question {
  day: string
  answer: (text: string) => void
  refuse: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Page extends StubbedDom {
  asked: Question[]
  day: (day: string, isHidden?: boolean) => ReactElement
  soon: (work?: () => void) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('page', async ({ task: _task }): Promise<Page> => {
  const dom = stubDom()
  const asked: Question[] = []
  const Day: FunctionComponent<{ day: string }> = ({ day }) =>
    useSuspenseQuery(
      queryOptions({
        queryKey: ['diary', 'get', day],
        queryFn: () =>
          new Promise<string>((resolve, reject) => {
            asked.push({ day, answer: resolve, refuse: () => reject(new ApiError(500, 'internal', 'broken')) })
          }),
      }),
    ).data
  const app = {
    user: userOf(),
    t: translator('en'),
    fmt: formatOf(),
  }
  return {
    ...dom,
    asked,
    soon: (work) =>
      act(async () => {
        work?.()
        await new Promise((resolve) => setTimeout(resolve, 5))
      }),
    day: (day, isHidden = false) => {
      const waiting = draw(UiWaiting, { fallback: 'grey', children: draw(Day, { day }) })
      const tab = draw(Activity, { mode: isHidden ? 'hidden' : 'visible', children: waiting })
      return draw(QueryClientProvider, { client: queryClient }, draw(AppContext, { value: app }, tab))
    },
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a part of a page that asks', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is grey until the answer is there, and then at once itself', async ({ page }) => {
    page.draw(page.day('monday'))
    expect(page.text()).toBe('grey')
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false)
    const start = performance.now()
    page.asked[0]?.answer('soup')
    await vi.waitFor(() => expect(page.text()).toBe('soup'), { interval: 1 })
    expect(performance.now() - start).toBeLessThan(100)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the old day until the new one is there', async ({ page }) => {
    page.draw(page.day('monday'))
    await page.soon(() => page.asked[0]?.answer('soup'))
    page.draw(page.day('tuesday'))
    await page.soon()
    expect(page.asked.map(({ day }) => day)).toEqual(['monday', 'tuesday'])
    expect(page.text()).toBe('soup')
    await page.soon(() => page.asked[1]?.answer('pasta'))
    expect(page.text()).toBe('pasta')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows what it had at once when its page comes back', async ({ page }) => {
    page.draw(page.day('monday'))
    await page.soon(() => page.asked[0]?.answer('soup'))
    page.draw(page.day('monday', true))
    page.draw(page.day('monday'))
    expect(page.text()).toBe('soup')
    expect(page.asked).toHaveLength(1)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what went wrong, and asks again when it is tapped', async ({ page }) => {
    page.draw(page.day('monday'))
    await page.soon(() => page.asked[0]?.refuse())
    expect(page.text()).toContain('Try again')
    await page.soon(() => document.querySelector('button')?.click())
    expect(page.text()).toBe('grey')
    await page.soon(() => page.asked[1]?.answer('soup'))
    expect(page.text()).toBe('soup')
  })
})
