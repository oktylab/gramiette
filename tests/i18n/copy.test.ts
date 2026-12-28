import { describe, expect, it } from 'vitest'
import { messages } from '@/i18n/messages'

interface Text {
  key: string
  en: string
  fr: string
}

interface Limit {
  /** characters */
  en: number
  fr: number
}

const LABEL: Limit = { en: 48, fr: 60 }

// Texts that are no label, by what their key ends in.
const LONGER: { keys: RegExp; limit: Limit }[] = [
  // behind the (i), or asked before something that cannot be undone
  { keys: /\.(info|ask)(\.|$)/, limit: { en: 220, fr: 270 } },
  // the reason under a verdict; a failure with its way out
  { keys: /\.(why|error)(\.|$)/, limit: { en: 60, fr: 75 } },
  // read by a screen reader or sent out of the app, never drawn
  { keys: /\.(aria|out)(\.|$)/, limit: { en: 200, fr: 240 } },
]

// Not the words of the wiki, and not the names of nutrients and units.
const texts: Text[] = Object.entries(messages)
  .filter(([key]) => !/^(wiki|data)\./.test(key))
  .map(([key, [en, fr]]) => ({ key, en, fr }))

const said = ({ key, en, fr }: Text): string => `${key}: ${en} | ${fr}`

// Whoever needs more than a label opens Info or the wiki.
describe('the words on the screens', () => {
  it('are labels, not paragraphs', () => {
    const long = texts.filter(({ key, en, fr }) => {
      const limit = LONGER.find(({ keys }) => keys.test(key))?.limit ?? LABEL
      return en.length > limit.en || fr.length > limit.fr
    })
    expect(long.map(said), 'Say it shorter, or move it behind Info (a key ending in .info)').toEqual([])
  })

  it('have no dashes, middle dots or exclamation marks', () => {
    expect(texts.filter(({ en, fr }) => /[\u2013\u2014\u00b7!]/.test(en + fr)).map(said)).toEqual([])
  })

  it('say "tu" in French, everywhere', () => {
    expect(texts.filter(({ fr }) => /\b(vous|votre|vos)\b/i.test(fr)).map(said)).toEqual([])
  })
})
