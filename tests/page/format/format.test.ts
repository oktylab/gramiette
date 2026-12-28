import { describe, expect, it } from 'vitest'
import { type Fmt, makeFormat, type Prefs } from '@/page/format/format'

const METRIC: Prefs = { locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' }
const metric = makeFormat(METRIC)
const imperial = makeFormat({ ...METRIC, unitSystem: 'imperial' })

it('a number has the digits that say something at its size', () => {
  expect([2480.6, 37.4, 4.26, 0.318, 0.0274, 0].map((value) => metric.num(value))).toEqual([
    '2,481',
    '37',
    '4.3',
    '0.32',
    '0.027',
    '0',
  ])
  expect(makeFormat({ ...METRIC, locale: 'fr' }).num(4.26)).toBe('4,3')
})

it('energy is in the unit the person reads, and so is the nutrient', () => {
  const kj = makeFormat({ ...METRIC, energyUnit: 'kj' })
  expect([metric.energy(250), kj.energy(250)]).toEqual(['250 kcal', '1,046 kJ'])
  expect([kj.nutrient('energy', 250), kj.nutrient('protein', 12)]).toEqual(['1,046 kJ', '12 g'])
})

describe('what is drunk', () => {
  it.each([
    [180, '180 ml', '6.1 fl oz'],
    [330, '330 ml', '11 fl oz'],
    [1000, '1 l', '34 fl oz'],
    [1700, '1.7 l', '57 fl oz'],
    [1250, '1.25 l', '42 fl oz'],
  ])('%i ml are %s, or %s', (ml, inLitres, inOunces) => {
    expect([metric.volume(ml), imperial.volume(ml)]).toEqual([inLitres, inOunces])
  })

  it('in a day is written in litres', () => {
    expect([metric.litres(2240), metric.litres(2240, 2), imperial.litres(2240)]).toEqual([
      '2.2 l',
      '2.24 l',
      '76 fl oz',
    ])
  })

  it('is typed in the unit it is read in, and stored in ml', () => {
    const stored = ({ volumeUnit, toMl }: Fmt): string => `10 ${volumeUnit} = ${Math.round(toMl(10))} ml`
    expect([metric, imperial].map(stored)).toEqual(['10 ml = 10 ml', '10 fl oz = 296 ml'])
    expect(imperial.fromMl(imperial.toMl(10))).toBe(10)
  })
})

describe('the two glasses', () => {
  const glasses = (small: number | null, large: number | null): number[] =>
    makeFormat({ ...METRIC, glasses: [small, large] }).glasses

  it('are a small and a large one where nobody chose', () => {
    expect(metric.glasses).toEqual([250, 500])
    expect(imperial.glasses.map((ml) => imperial.volume(ml))).toEqual(['8 fl oz', '16 fl oz'])
  })

  it('are those the person chose, the smaller first, and one when both are the same', () => {
    expect(glasses(null, 400)).toEqual([250, 400])
    expect(glasses(600, 150)).toEqual([150, 600])
    expect(glasses(null, 250)).toEqual([250])
  })
})

it('weights line up in a list: always one decimal', () => {
  expect([71, 70.46].map((kg) => metric.weight(kg))).toEqual(['71.0 kg', '70.5 kg'])
  expect(imperial.weight(71)).toBe('156.5 lb')
})
