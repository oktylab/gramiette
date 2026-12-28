import { describe, expect, it } from 'vitest'
import { TEXT_ORDER, textScaleFor } from '@/page/app/textSize'
import { stubPage } from '../../stubs/page'
import { css } from '../../support/stylesheet'

const onIphone = (applePx: number): number => textScaleFor('default', stubPage({ applePx }).browser)

it('grows with every step, and is not scaled at the default', () => {
  const { browser } = stubPage()
  const scales = TEXT_ORDER.map((size) => textScaleFor(size, browser))
  expect(scales).toEqual(scales.toSorted((a, b) => a - b))
  expect(new Set(scales).size).toBe(TEXT_ORDER.length)
  expect(textScaleFor('default', browser)).toBe(1)
})

describe('on an iPhone', () => {
  it.each([
    [17, 1],
    [19, 1.12],
    [15, 0.88],
  ])('text of %i px is the usual size times %d', (px, scale) => {
    expect(onIphone(px)).toBe(scale)
  })

  it('stays between the smallest and the largest step', () => {
    const { browser } = stubPage()
    expect(onIphone(60)).toBe(textScaleFor('largest', browser))
    expect(onIphone(9)).toBe(textScaleFor('smallest', browser))
  })

  it.each([0, -1, NaN])('counts for nothing when it is %d px', (px) => {
    expect(onIphone(px)).toBe(1)
  })

  it('does not count for a size the person picked', () => {
    const { browser } = stubPage({ applePx: 28 })
    expect(textScaleFor('small', browser)).toBe(textScaleFor('small', stubPage().browser))
  })
})

it('reaches every text: the stylesheet has no font size in px', () => {
  expect(css.match(/font-size:\s*[\d.]+px/g)).toBeNull()
})
