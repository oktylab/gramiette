import { describe, expect, it as base } from 'vitest'
import { messages } from '@/i18n/messages'

/** `texts`: each text in both languages, and `said`, how a failure names it. Not the wiki, nor names of nutrients and units */
const it = base.extend('texts', () =>
  Object.entries(messages)
    .filter(([key]) => !/^(wiki|data)\./.test(key))
    .map(([key, [en, fr]]) => ({ key, en, fr, said: `${key}: ${en} | ${fr}` })),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whoever needs more than a label opens Info or the wiki.
describe('the words on the screens', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are labels, not paragraphs', ({ texts }) => {
    // texts that are no label, by what their key ends in, and how many characters they may have
    const longer = [
      // behind the (i), or asked before something that cannot be undone
      { keys: /\.(info|ask)(\.|$)/, limit: { en: 220, fr: 270 } },
      // the reason under a verdict; a failure with its way out
      { keys: /\.(why|error)(\.|$)/, limit: { en: 60, fr: 75 } },
      // read by a screen reader or sent out of the app, never drawn
      { keys: /\.(aria|out)(\.|$)/, limit: { en: 200, fr: 240 } },
    ]
    const long = texts.filter(({ key, en, fr }) => {
      const limit = longer.find(({ keys }) => keys.test(key))?.limit ?? { en: 48, fr: 60 }
      return en.length > limit.en || fr.length > limit.fr
    })
    expect(
      long.map(({ said }) => said),
      'Say it shorter, or move it behind Info (a key ending in .info)',
    ).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('have no dashes, middle dots or exclamation marks', ({ texts }) => {
    expect(texts.filter(({ en, fr }) => /[\u2013\u2014\u00b7!]/.test(en + fr)).map(({ said }) => said)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('say "tu" in French, everywhere', ({ texts }) => {
    expect(texts.filter(({ fr }) => /\b(vous|votre|vos)\b/i.test(fr)).map(({ said }) => said)).toEqual([])
  })
})
