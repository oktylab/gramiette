import { describe, expect, it } from 'vitest'
import { type Facts, newsOf } from '@/features/today/news'
import { translator } from '@/i18n'
import { dayOf, intakeOf } from '../../builders/diary'

const TWICE = '00000000-0000-4000-8000-000000000002'
const day = dayOf({ supplementIntakes: [intakeOf(), intakeOf({ id: TWICE })], possibleDoubleCount: [TWICE] })
const textsOf = (facts: Partial<Facts>): string[] =>
  newsOf({ today: '2026-03-02', backup: null, isCheckInDue: false, day: undefined, ...facts }, translator('en')).map(
    ({ text }) => text,
  )

describe('the news above the overview', () => {
  it('is empty when there is none', () => {
    expect(textsOf({ day: dayOf() })).toEqual([])
  })

  it('puts a backup that failed first, then the check-in, then what counts twice', () => {
    expect(textsOf({ backup: 'full', isCheckInDue: true, day })).toEqual([
      'No room for the backup',
      'Weekly check-in ready',
      'Zinc counts twice',
    ])
  })

  it('has a new name every day, so that a closed one comes back tomorrow', () => {
    const idOn = (today: string): string | undefined =>
      newsOf({ today, backup: 'full', isCheckInDue: false, day }, translator('en'))[0]?.id
    expect(idOn('2026-03-02')).not.toBe(idOn('2026-03-03'))
  })
})
