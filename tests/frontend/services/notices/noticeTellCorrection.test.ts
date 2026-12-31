import { afterEach, describe, expect, it as base } from 'vitest'
import { translator } from '@/shared/i18n/language/translator'
import { noticeTellCorrection } from '@/frontend/services/notices/noticeTellCorrection'
import { type NoticeToast, noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { makeFormat } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('said', () => (targets: object, isOwn = false): NoticeToast | null => {
  const before = { energy: 3130, protein: 140, fat: 70 }
  const news = {
    isOwn,
    effectiveFrom: '2026-12-28',
    from: { targets: before },
    to: { targets: { ...before, ...targets } },
  }
  const fmt = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })
  noticeTellCorrection(news, { t: translator('en'), fmt }, { take: () => undefined, undo: () => undefined })
  return noticeToasts.now()
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('tellCorrection', () => {
  afterEach(() => noticeToasts.remove())

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names the new calories, or what else moved, with a way back', ({ said }) => {
    expect(said({ energy: 2330, protein: 135 })).toMatchObject({
      about: '2,330 kcal a day',
      text: 'Your new target',
      action: { label: 'Undo' },
    })
    expect(said({ protein: 105 })?.about).toBe('Protein: 105 g a day')
    expect(said({ water: 2500 })?.text).toBe('Your targets have changed')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('offers the new calories beside a target typed by hand', ({ said }) => {
    expect(said({ energy: 2330 }, true)).toMatchObject({
      text: 'Your own target stays',
      action: { label: 'Use 2,330 kcal' },
    })
  })
})
