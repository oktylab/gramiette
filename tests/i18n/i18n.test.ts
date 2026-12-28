import { describe, expect, it } from 'vitest'
import { translator } from '@/i18n'
import { intlLocale, pickLocale } from '@/i18n/locales'
import { messages } from '@/i18n/messages'

const TEXTS = Object.entries(messages)
const placeholders = (text: string): string => [...text.matchAll(/\{\w+\}/g)].flat().sort().join()

describe('translations', () => {
  it('none is empty, and both languages have the same placeholders', () => {
    for (const [key, [en, fr]] of TEXTS) {
      expect(en.trim(), key).not.toBe('')
      expect(fr.trim(), key).not.toBe('')
      expect(placeholders(fr), key).toBe(placeholders(en))
    }
    expect(translator('fr')('meta.locale')).toBe('fr')
    for (const locale of ['en', 'fr']) expect(translator(locale)('weekday.short').split(',')).toHaveLength(7)
  })
  it('fills in the values, and falls back to English for unknown languages', () => {
    expect(translator('fr')('add.logged', { name: 'Avoine' })).toContain('Avoine')
    expect(translator('xx')('common.save')).toBe('Save')
  })
  it('writes a value as it is, also one that looks like a pattern', () => {
    expect(translator('en')('add.logged', { name: 'Mac $& Cheese' })).toBe('Logged Mac $& Cheese')
  })
  it('uses no em dashes', () => {
    for (const [key, sides] of TEXTS) for (const text of sides) expect(text.includes('\u2014'), key).toBe(false)
  })
  it('takes the first language of the phone that the app speaks, else English', () => {
    expect(pickLocale(['de-CH', 'fr-CH', 'en'])).toBe('fr')
    expect(pickLocale(['en-US', 'fr'])).toBe('en')
    expect(pickLocale(['ja-JP'])).toBe('en')
    expect(pickLocale(undefined)).toBe('en')
    expect(intlLocale('fr')).toBe('fr-FR')
    expect(intlLocale('xx')).toBe('en-GB')
  })
})
