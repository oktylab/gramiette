import { afterEach, describe, expect, it as base } from 'vitest'
import { translator } from '@/i18n'
import { tellCorrection } from '@/page/app/tellCorrection'
import { type Toast, toasts } from '@/page/app/toasts'
import { makeFormat } from '@/page/format/format'

/** `said(targets, isOwn)`: what the screen says after a correction gave these targets, `isOwn`: beside one typed by hand */
const it = base.extend('said', () => (targets: object, isOwn = false): Toast | null => {
  const before = { energy: 3130, protein: 140, fat: 70 }
  const row = { effectiveFrom: '2026-12-28' }
  const news = { isOwn, from: [{ ...row, targets: before }], to: [{ ...row, targets: { ...before, ...targets } }] }
  const fmt = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })
  tellCorrection(news, { t: translator('en'), fmt }, () => Promise.resolve(true))
  return toasts.now()
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('tellCorrection', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  afterEach(() => toasts.remove())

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
