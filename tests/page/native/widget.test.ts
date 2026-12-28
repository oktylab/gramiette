import { describe, expect, it } from 'vitest'
import { translator } from '@/i18n'
import { makeFormat } from '@/page/format/format'
import { dayEnds, widgetFace } from '@/page/native/widget'

const t = translator('en')
const fmt = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })
const targets = { energy: 2100, protein: 150, water: 2400 }

describe('the face of the widget', () => {
  it('says what is left, with protein below', () => {
    expect(widgetFace({ energy: 803, protein: 66.4, water: 250 }, targets, { calories: true, t, fmt })).toEqual({
      big: '1,297',
      word: 'kcal left',
      line: 'Protein 66 g of 150 g',
    })
  })
  it('says how far over the target, never a negative number', () => {
    expect(widgetFace({ energy: 2400, protein: 150, water: 0 }, targets, { calories: true, t, fmt })).toMatchObject({
      big: '300',
      word: 'kcal over',
    })
  })
  it('says what was eaten when there is no target', () => {
    expect(widgetFace({ energy: 803, protein: 66, water: 0 }, null, { calories: true, t, fmt })).toEqual({
      big: '803',
      word: 'kcal eaten',
      line: '66 g',
    })
  })
  it('keeps calories off the home screen for who hides them in the app', () => {
    const face = widgetFace({ energy: 803, protein: 66, water: 250 }, targets, { calories: false, t, fmt })
    expect(face).toEqual({ big: '66 g', word: 'Protein', line: '0.3 l of 2.4 l' })
    expect(JSON.stringify(face)).not.toMatch(/kcal|803/)
  })
  it('starts an empty day at the full target', () => {
    expect(widgetFace({ water: 0 }, targets, { calories: true, t, fmt })).toEqual({
      big: '2,100',
      word: 'kcal left',
      line: 'Protein 0 g of 150 g',
    })
  })
})

describe('the end of the day', () => {
  const at = (hour: number, minute = 0): Date => new Date(2026, 11, 28, hour, minute)
  it('is the next midnight', () => {
    expect(new Date(dayEnds(at(23, 59)))).toEqual(new Date(2026, 11, 29, 0, 0))
    expect(new Date(dayEnds(at(0, 0)))).toEqual(new Date(2026, 11, 29, 0, 0))
  })
  it("follows the person's own start of the day", () => {
    expect(new Date(dayEnds(at(1, 30), 4))).toEqual(new Date(2026, 11, 28, 4, 0))
    expect(new Date(dayEnds(at(12), 4))).toEqual(new Date(2026, 11, 29, 4, 0))
  })
})
