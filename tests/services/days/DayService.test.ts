import { describe, expect, it } from 'vitest'
import { type DayInfo, days } from '@/contracts/days'
import type { Sent } from '@/core/endpoint'
import { openApp } from '../../support/openApp'

const DAY = '2026-10-16'
const OCTOBER = { from: '2026-10-01', to: '2026-10-31' }

describe('DayService', () => {
  const app = openApp()

  async function save(body: Sent<typeof days.save>['body'], date = DAY): Promise<DayInfo> {
    const { day } = await app.ask(days.save, { params: { date }, body })
    return day
  }

  it('knows nothing about a day nobody said anything about', async () => {
    expect(await app.ask(days.get, { params: { date: DAY } })).toEqual({ day: { status: null, tags: [], note: null } })
    expect(await app.ask(days.list, { query: OCTOBER })).toEqual({ items: [] })
  })

  it('changes only what is sent', async () => {
    expect(await save({ note: '  Dinner out  ' })).toEqual({ status: null, tags: [], note: 'Dinner out' })
    expect(await save({ status: 'partial' })).toEqual({ status: 'partial', tags: [], note: 'Dinner out' })
    expect(await save({})).toEqual({ status: 'partial', tags: [], note: 'Dinner out' })
    expect(await app.ask(days.get, { params: { date: DAY } })).toEqual({
      day: { status: 'partial', tags: [], note: 'Dinner out' },
    })
  })

  it('keeps each tag once, in the order of the list', async () => {
    const { tags } = await save({ tags: ['travel', 'salty', 'salty'] })
    expect(tags).toEqual(['salty', 'travel'])
  })

  it('remembers the day life changed', async () => {
    const { tags } = await save({ tags: ['lifeChange'] })
    expect(tags).toEqual(['lifeChange'])
  })

  it('lists the days of a range, both ends included, oldest first', async () => {
    for (const date of ['2026-10-31', '2026-10-01', '2026-09-30', '2026-11-01']) await save({ status: 'fast' }, date)

    expect(await app.ask(days.list, { query: OCTOBER })).toEqual({
      items: [
        { date: '2026-10-01', status: 'fast', tags: [], note: null },
        { date: '2026-10-31', status: 'fast', tags: [], note: null },
      ],
    })
  })

  it('forgets a day that has nothing left to say, also when that is said twice', async () => {
    await save({ status: 'fast', tags: ['sick'], note: 'Flu' })
    const NOTHING = { status: null, tags: [], note: '' }

    expect(await save(NOTHING)).toEqual({ status: null, tags: [], note: null })
    expect(await save(NOTHING)).toEqual({ status: null, tags: [], note: null })
    expect(await app.ask(days.list, { query: OCTOBER })).toEqual({ items: [] })
  })

  it('takes a note of 1000 letters', async () => {
    const { note } = await save({ note: 'x'.repeat(1000) })
    expect(note).toHaveLength(1000)
  })

  it.each([
    ['a note of 1001 letters', { note: 'x'.repeat(1001) }],
    ['a tag it does not know', { tags: ['holiday'] }],
    ['a status it does not know', { status: 'done' }],
    ['a field it does not know', { mood: 'good' }],
  ])('refuses %s', async (_what, body) => {
    expect(await app.refusal(days.save, { params: { date: DAY }, body })).toBe('invalid_input')
  })

  it.each(['soon', '2026-02-30'])('refuses the date %s', async (date) => {
    expect(await app.refusal(days.save, { params: { date }, body: { note: 'x' } })).toBe('invalid_input')
    expect(await app.refusal(days.get, { params: { date } })).toBe('invalid_input')
  })

  it('refuses a range that ends before it starts', async () => {
    expect(await app.refusal(days.list, { query: { from: '2026-10-02', to: '2026-10-01' } })).toBe('invalid_range')
  })
})
