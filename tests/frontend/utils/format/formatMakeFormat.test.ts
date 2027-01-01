import { describe, expect, it as base } from 'vitest'
import { type FormatFmt, makeFormat, type FormatPrefs } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'formatWith',
    () =>
      (prefs: Partial<FormatPrefs>): FormatFmt =>
        makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric', ...prefs }),
  )
  .extend('metric', ({ formatWith }) => formatWith({}))
  .extend('imperial', ({ formatWith }) => formatWith({ unitSystem: 'imperial' }))
  .extend('french', ({ formatWith }) => formatWith({ locale: 'fr' }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a number', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the digits that say something at its size, written as each language does', ({ metric, french }) => {
    const sizes = [2480.6, 37.4, 10.4, 4.26, 1.26, 0.996, 0.318, 0.0274, 0, -4.26]
    expect(sizes.map((value) => metric.num(value))).toEqual([
      '2,481',
      '37',
      '10',
      '4.3',
      '1.3',
      '1',
      '0.32',
      '0.027',
      '0',
      '-4.3',
    ])
    expect(sizes.map((value) => french.num(value))).toEqual([
      '2\u202f481',
      '37',
      '10',
      '4,3',
      '1,3',
      '1',
      '0,32',
      '0,027',
      '0',
      '-4,3',
    ])
    expect([0.04, 9.96, 10.4].map(metric.amount), 'an amount never has more than one').toEqual(['0', '10', '10'])
    expect(metric.num(2, 2, 2)).toBe('2.00')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of energy is in the unit the person reads, and a weight always has one decimal', ({
    metric,
    imperial,
    french,
    formatWith,
  }) => {
    const kj = formatWith({ energyUnit: 'kj' })
    expect([metric.energy(250), kj.energy(250), french.energy(1102)]).toEqual([
      '250 kcal',
      '1,046 kJ',
      '1\u202f102 kcal',
    ])
    expect([kj.nutrient('energy', 250), kj.nutrient('protein', 12)]).toEqual(['1,046 kJ', '12 g'])
    expect([71, 70.46].map((kg) => metric.weight(kg))).toEqual(['71.0 kg', '70.5 kg'])
    expect([imperial.weight(71), french.weight(70.46)]).toEqual(['156.5 lb', '70,5 kg'])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what is weighed out and drunk', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is in grams and litres, or in ounces', ({ metric, imperial, french }) => {
    const read = [
      [180, '180 ml', '6.1 fl oz'],
      [330, '330 ml', '11 fl oz'],
      [1000, '1 l', '34 fl oz'],
      [1700, '1.7 l', '57 fl oz'],
      [1250, '1.25 l', '42 fl oz'],
    ] as const
    for (const [ml, inLitres, inOunces] of read)
      expect.soft([metric.volume(ml), imperial.volume(ml)], `${ml} ml`).toEqual([inLitres, inOunces])
    expect([metric.litres(2240), metric.litres(2240, 2), imperial.litres(2240), french.litres(2240)]).toEqual([
      '2.2 l',
      '2.24 l',
      '76 fl oz',
      '2,2 l',
    ])
    expect([metric.grams(4.26), metric.grams(150, 'ml'), imperial.grams(100), imperial.grams(100, 'ml')]).toEqual([
      '4.3 g',
      '150 ml',
      '3.5 oz',
      '3.4 fl oz',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is typed in the unit it is read in, and kept in ml', ({ metric, imperial }) => {
    const kept = ({ volumeUnit, toMl }: FormatFmt): string => `10 ${volumeUnit} = ${Math.round(toMl(10))} ml`
    expect([metric, imperial].map(kept)).toEqual(['10 ml = 10 ml', '10 fl oz = 296 ml'])
    expect([metric.fromMl(250), imperial.fromMl(imperial.toMl(10))]).toEqual([250, 10])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes in two glasses, those of the person or the usual ones, the smaller first', ({ imperial, formatWith }) => {
    const sizes = [undefined, [null, 400], [600, 150], [null, 250]] as const
    expect(sizes.map((glasses) => formatWith(glasses ? { glasses } : {}).glasses)).toEqual([
      [250, 500],
      [250, 400],
      [150, 600],
      [250],
    ])
    expect(imperial.glasses.map((ml) => imperial.volume(ml))).toEqual(['8 fl oz', '16 fl oz'])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a day and an hour', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are written as each language does, and the week begins where the person says', ({
    metric,
    french,
    formatWith,
  }) => {
    const words = ({ date, clock }: FormatFmt): string[] => [
      date('2026-12-28'),
      date('2027-01-01', { day: 'numeric', month: 'long', year: 'numeric' }),
      clock('07:05'),
      clock('19:30'),
    ]
    expect(words(metric)).toEqual(['Mon 28 Dec', '1 January 2027', '07:05', '19:30'])
    expect(words(french)).toEqual(['lun. 28 déc.', '1 janvier 2027', '07:05', '19:30'])
    const week = (prefs: Partial<FormatPrefs>): unknown[] => {
      const { weekdays, weekOf } = formatWith(prefs)
      return [weekdays[0], weekOf('2027-01-01')]
    }
    expect([week({}), week({ weekStart: 'saturday' }), week({ weekStart: 'sunday' })], 'a Friday').toEqual([
      [1, '2026-12-28'],
      [6, '2026-12-26'],
      [0, '2026-12-27'],
    ])
  })
})
