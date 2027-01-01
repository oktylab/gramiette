import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { describe, expect, it as base } from 'vitest'
import { queryRefresh } from '@/frontend/services/query/queryRefresh'
import { settled } from '../../../plugins/stubs/engine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Question {
  key: string
  answer: (data: string) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('client', () => new QueryClient())
  .extend('asked', (): Question[] => [])
  .extend('show', ({ client, asked }) => (key: string): (() => void) => {
    const queryFn = (): Promise<string> =>
      new Promise((resolve) => {
        const answer = async (data: string): Promise<void> => {
          resolve(data)
          await settled()
        }
        asked.push({ key, answer })
      })
    return new QueryObserver(client, { queryKey: ['diary', 'get', key], queryFn }).subscribe(() => undefined)
  })
  .extend(
    'refresh',
    ({ client }) =>
      (): void =>
        void queryRefresh(client, [['diary']]),
  )
  .extend(
    'names',
    ({ asked }) =>
      (): string[] =>
        asked.map(({ key }) => key),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a change makes old', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks for what is on screen, then for the 12 pages left last, the newest first', async ({
    asked,
    show,
    refresh,
    names,
  }) => {
    show('shown')
    await asked[0]?.answer('1')
    for (let page = 1; page <= 14; page++) {
      const leave = show(`${page}`)
      await asked[page]?.answer('1')
      leave()
    }
    asked.length = 0
    refresh()
    expect(names()).toEqual(['shown'])
    await asked[0]?.answer('2')
    expect(names()).toEqual(['shown', '14', '13', '12', '11', '10', '9', '8', '7', '6', '5', '4', '3'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks again when the first question left before the change', async ({ client, asked, show, refresh }) => {
    show('day')
    refresh()
    await asked[0]?.answer('before the change')
    expect(asked).toHaveLength(2)
    await asked[1]?.answer('after the change')
    expect(client.getQueryData(['diary', 'get', 'day'])).toBe('after the change')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks again for a page left while it was asked for', async ({ client, asked, show, refresh }) => {
    const leave = show('day')
    await asked[0]?.answer('1')
    await client.invalidateQueries({ queryKey: ['diary'], refetchType: 'none' })
    void client.refetchQueries({ queryKey: ['diary'] })
    leave()
    refresh()
    await asked[1]?.answer('before the change')
    await asked[2]?.answer('after the change')
    expect(client.getQueryData(['diary', 'get', 'day'])).toBe('after the change')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves alone what the change does not touch', async ({ client, asked, show }) => {
    show('day')
    await asked[0]?.answer('1')
    await queryRefresh(client, [['foods']])
    expect(asked).toHaveLength(1)
  })
})
