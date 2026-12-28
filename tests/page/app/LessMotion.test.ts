import { describe, expect, it } from 'vitest'
import { lessMotion, reducedMotion } from '@/page/app/LessMotion'
import { stubPage } from '../../stubs/page'
import { css } from '../../support/stylesheet'

const REDUCED = '(prefers-reduced-motion: reduce)'

describe('the switch of the app', () => {
  it('answers whoever asks the browser for less motion with yes, and nothing else', () => {
    const { browser, classes } = stubPage()
    lessMotion.set(false, browser)
    expect([classes.has('reduce-motion'), reducedMotion(browser)]).toEqual([false, false])
    lessMotion.set(true, browser)
    expect([classes.has('reduce-motion'), reducedMotion(browser)]).toEqual([true, true])
    expect(browser.matchMedia(REDUCED).media).toBe(REDUCED)
    expect(browser.matchMedia('(display-mode: standalone)').matches).toBe(false)
    lessMotion.set(false, browser)
    expect([classes.has('reduce-motion'), reducedMotion(browser)]).toEqual([false, false])
  })

  it('leaves the one of the phone in force while it is off', () => {
    const { browser } = stubPage({ asksForLess: true })
    lessMotion.set(false, browser)
    expect(reducedMotion(browser)).toBe(true)
  })
})

it('stops the same things in the stylesheet as the one of the phone', () => {
  const rules = [...css.matchAll(/\*::after \{\s*(animation: none !important;[^}]*)\}/g)]
  const [ofThePhone, ofTheApp] = rules.map((rule) => rule.at(1)?.replace(/\s+/g, ' '))
  expect(ofThePhone).toBeTruthy()
  expect(ofTheApp).toBe(ofThePhone)
})
