import { describe, expect, it } from 'vitest'
import { type Facts, newsOf } from '@/features/today/news'
import { translator } from '@/i18n'

const textsOf = (facts: Partial<Facts>): string[] =>
  newsOf({ today: '2026-03-02', backup: null, isCheckInDue: false, ...facts }, translator('en')).map(({ text }) => text)

describe('the news above the overview', () => {
  it('is empty when there is none', () => {
    expect(textsOf({})).toEqual([])
  })

  it('puts a backup that failed first, then the check-in', () => {
    expect(textsOf({ backup: 'full', isCheckInDue: true })).toEqual(['No room for the backup', 'Weekly check-in ready'])
  })

  it('has a new name every day, so that a closed one comes back tomorrow', () => {
    const idOn = (today: string): string | undefined =>
      newsOf({ today, backup: 'full', isCheckInDue: false }, translator('en'))[0]?.id
    expect(idOn('2026-03-02')).not.toBe(idOn('2026-03-03'))
  })
})
