import { describe, expect, it } from 'vitest'
import { type Anchor, menuPlace } from '@/components/ui/menuPlace'

const SCREEN = { width: 390, height: 844 }
const MENU = { width: 200, height: 240 }

const button = (left: number, top: number): Anchor => ({ left, top, width: 44, right: left + 44, bottom: top + 44 })

describe('where a menu opens', () => {
  it('under its button, from the side the button is on', () => {
    expect(menuPlace(button(330, 20), MENU, SCREEN)).toEqual({ left: 174, top: 70, transformOrigin: 'top right' })
    expect(menuPlace(button(20, 20), MENU, SCREEN)).toEqual({ left: 20, top: 70, transformOrigin: 'top left' })
  })

  it('above it where there is no room below', () => {
    // 542 + 44 + 6 + 240 ends at 832, 12 above the end of the screen: the last place that fits
    expect(menuPlace(button(330, 542), MENU, SCREEN)).toMatchObject({ top: 592, transformOrigin: 'top right' })
    expect(menuPlace(button(330, 543), MENU, SCREEN)).toMatchObject({ top: 297, transformOrigin: 'bottom right' })
  })

  it('never nearer to the edge of the screen than 12', () => {
    expect(menuPlace(button(2, 20), MENU, SCREEN).left).toBe(12)
    expect(menuPlace(button(344, 20), MENU, SCREEN).left).toBe(178)
    expect(menuPlace(button(330, 100), { width: 200, height: 800 }, SCREEN).top).toBe(12)
  })
})
