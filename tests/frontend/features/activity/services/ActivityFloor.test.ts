import { describe, expect, it as base } from 'vitest'
import { ActivityFloor } from '@/frontend/features/activity/services/ActivityFloor'
import { openWindow } from '../../../../plugins/screen/screenWindow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('standing', () => {
  const { innerHeight: screen } = openWindow()
  const [card, edge] = [document.createElement('section'), document.createElement('div')]
  document.body.append(card)
  const home = { high: 300 }
  const up = (): number => -Number.parseFloat(card.style.translate.split(' ')[1] ?? '0') || 0
  edge.getBoundingClientRect = () => new DOMRect(0, screen - home.high - up(), 0, 0)
  const floor = new ActivityFloor()
  floor.stands(card, edge)
  const size = (sheet: HTMLElement, high: number, end = 0): HTMLElement =>
    Object.defineProperties(sheet, {
      offsetHeight: { value: high, configurable: true },
      offsetTop: { value: screen - end - high, configurable: true },
    })
  const sheetOf = (high: number, end?: number): HTMLElement => size(document.createElement('div'), high, end)
  return { floor, card, home, size, sheetOf, high: () => home.high + up() }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the edge of the card, on which the row over the map stands', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('meets a higher and a lower sheet, never under its edge, and comes home', ({ standing }) => {
    const { floor, card, sheetOf, high } = standing
    for (const sheetHigh of [220, 300, 520]) {
      const sheet = sheetOf(sheetHigh)
      floor.lie(sheet)
      for (const low of [sheetHigh, sheetHigh * 0.7, sheetHigh * 0.2]) {
        floor.move(low)
        expect.soft(high(), `${sheetHigh}, ${low} down`).toBeGreaterThanOrEqual(sheetHigh - low)
      }
      expect.soft(card.dataset.floor, 'the card is seen meanwhile').toBeUndefined()
      floor.move(0)
      expect.soft([high(), card.dataset.floor], 'the sheet lies still').toEqual([sheetHigh, 'under'])
      floor.leave(sheet)
      expect.soft([high(), card.dataset.floor], 'the sheet is gone').toEqual([300, undefined])
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes from one sheet to the next without coming home between, and back to one that waited', ({ standing }) => {
    const { floor, card, sheetOf, high } = standing
    const [layers, fine, place] = [sheetOf(480), sheetOf(400), sheetOf(260)]
    floor.lie(layers)
    floor.move(0)
    floor.lie(fine)
    floor.leave(layers)
    floor.move(200)
    expect([high(), card.dataset.floor], 'half way').toEqual([440, 'bare'])
    floor.move(0)
    floor.lie(place)
    floor.move(0)
    expect(high()).toBe(260)
    floor.leave(place)
    expect([high(), card.dataset.floor], 'the one before is there again').toEqual([400, 'under'])
    floor.leave(fine)
    expect(high()).toBe(300)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays with the sheet when either grows, and at home under one that floats', ({ standing }) => {
    const { floor, home, size, sheetOf, high } = standing
    const sheet = sheetOf(400)
    floor.lie(sheet)
    floor.move(0)
    home.high = 350
    floor.hold()
    expect(high(), 'the card grew').toBe(400)
    size(sheet, 460)
    floor.hold()
    expect(high(), 'the sheet grew').toBe(460)
    floor.leave(sheet)
    const floating = sheetOf(400, 34)
    floor.lie(floating)
    floor.move(0)
    expect(high()).toBe(350)
  })
})
