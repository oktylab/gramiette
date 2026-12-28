import { describe, expect, it } from 'vitest'
import { Keyboard } from '@/page/app/Keyboard'

const WIDTH = 390

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What it answers to each height, one after the other.
function closedAt(heights: number[], keyboard = new Keyboard()): boolean[] {
  return heights.map((height) => keyboard.hasClosed({ width: WIDTH, height }))
}

describe('the keyboard of a phone', () => {
  it('has closed once the page is as tall as before', () => {
    expect(closedAt([844, 500, 844])).toEqual([false, false, true])
  })

  it('says so once, also when it slides in and out in steps', () => {
    expect(closedAt([844, 780, 600, 500, 600, 740, 844, 844])).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
      false,
      false,
    ])
  })

  it('says so every time', () => {
    expect(closedAt([844, 500, 844, 500, 844])).toEqual([false, false, true, false, true])
  })

  it('stays open when another field brings a lower one', () => {
    expect(closedAt([844, 480, 540, 480])).toEqual([false, false, false, false])
  })

  it('takes more than 120 px: a bar of the browser is not one', () => {
    expect(closedAt([844, 724, 844])).toEqual([false, false, false])
    expect(closedAt([844, 723, 844])).toEqual([false, false, true])
  })

  it('has not closed when the phone was turned', () => {
    const keyboard = new Keyboard()
    closedAt([844, 500], keyboard)
    expect(keyboard.hasClosed({ width: 844, height: 390 })).toBe(false)
    expect(keyboard.hasClosed({ width: 844, height: 390 })).toBe(false)
  })
})
