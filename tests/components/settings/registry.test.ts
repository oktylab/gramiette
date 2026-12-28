import { describe, expect, it } from 'vitest'
import { digitsOf, inUnits, shown, stored } from '@/components/settings/registry'
import { APP_SETTINGS } from '@/config/settings/app'
import { defineSettings, type NumberSpec } from '@/config/settings/define'
import { ENERGY } from '@/config/settings/energy'
import { floorsOf, MATHS } from '@/features/you/maths/mathsSettings'
import { messages } from '@/i18n/messages'
import { makeFormat } from '@/page/format/format'

describe('the settings of the engine', () => {
  const maths = Object.values(MATHS).flat()

  it('that a person can change have a name, and so have their options', () => {
    const wanted = maths.flatMap((key) => {
      const spec = ENERGY.specs[key]
      const options = spec.kind === 'choice' ? spec.options.map((option) => `you.set.${key}.${option}`) : []
      return [`you.set.${key}`, ...options]
    })
    expect(wanted.filter((key) => !Object.hasOwn(messages, key))).toEqual([])
  })

  it('that are not on the page are not settings any more', () => {
    expect([...maths].sort()).toEqual([...ENERGY.keys].sort())
  })

  it('show the minimum of the person, and both when the maths takes the average', () => {
    expect(floorsOf({ sex: 'male', calcAs: null })).toEqual(['floorMale'])
    expect(floorsOf({ sex: 'other', calcAs: 'female' })).toEqual(['floorFemale'])
    expect(floorsOf({ sex: 'other', calcAs: null })).toHaveLength(2)
  })

  it('show a share as a percentage and store it as a share', () => {
    const spec = ENERGY.specs.maxDeficit
    expect(shown(spec, 0.33)).toBe(33)
    expect(stored(spec, 40)).toBeCloseTo(0.4)
    expect(stored(spec, 400)).toBe(spec.max)
  })
})

describe('a number in the units of the person', () => {
  const metric = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric' })
  const imperial = makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'imperial' })
  const { glassSmall, glassLarge, dayStartHour } = APP_SETTINGS.specs

  it('stays as it is in ml', () => {
    for (const spec of [glassSmall, glassLarge, dayStartHour]) expect(inUnits(spec, metric)).toBe(spec)
  })

  it('is typed in whole fluid ounces and kept in ml', () => {
    const glass = inUnits(glassSmall, imperial)
    expect([glass.unit, shown(glass, glass.step), digitsOf(glass), shown(glass, 237)]).toEqual(['fl oz', 1, 0, 8])
    // 12 x 29.5735
    expect(stored(glass, 12)).toBeCloseTo(354.88, 1)
    for (const typed of [0, 999]) {
      expect(stored(glass, typed)).toBeGreaterThanOrEqual(30)
      expect(stored(glass, typed)).toBeLessThanOrEqual(2000)
    }
  })

  it('keeps a whole number whole, or the engine would refuse it', () => {
    const whole: NumberSpec = { kind: 'number', default: 250, min: 50, max: 1500, step: 50, unit: 'ml', whole: true }
    expect(stored(inUnits(whole, imperial), 10)).toBe(296)
  })
})

it('a table of settings with a default outside its own limits does not load', () => {
  expect(() => defineSettings({ x: { kind: 'number', default: 9, min: 1, max: 5, step: 1 } })).toThrow(/x/)
})
