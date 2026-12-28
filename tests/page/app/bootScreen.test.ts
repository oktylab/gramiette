import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MARK } from '@/components/shell/Logo'
import { BOOT_CSS, BOOT_MARKUP } from '@/page/app/bootScreen'

it('is the mark and a bar, without words', () => {
  expect(BOOT_MARKUP).toContain(MARK)
  expect(BOOT_MARKUP).toContain('id="boot-bar"')
  expect(BOOT_MARKUP.replace(/<[^>]*>/g, '')).toBe('')
})

it('stands still from the first moment, the bar too', () => {
  expect(BOOT_CSS).not.toMatch(/animation|keyframes/)
  expect(BOOT_CSS).not.toMatch(/#boot svg\{[^}]*(opacity|transition)/)
})

describe("Android's launch screen before it", () => {
  const launch = readFileSync('mobile/android/app/src/main/res/drawable/splash_icon.xml', 'utf8')
  const numbers = (text: string, pattern: RegExp): number[] => (pattern.exec(text) ?? []).slice(1).map(Number)

  it('has the mark in the same size', () => {
    const [scale] = numbers(launch, /scaleX="([\d.]+)"/)
    expect(numbers(BOOT_CSS, /#boot svg\{[^}]*;width:(\d+)px/)).toEqual([580 * (scale ?? 0)])
  })

  it('has the empty bar in the same place', () => {
    const [fromMiddle, width, height] = numbers(BOOT_CSS, /50% \+ (\d+)px\);width:(\d+)px;height:(\d+)px/)
    const [x, y, straight, thick] = numbers(launch, /M(\d+) (\d+)h(\d+)a2 2 0 0 1 0 (\d+)h/)
    const middle = 288 / 2
    expect([y, thick]).toEqual([middle + (fromMiddle ?? 0), height])
    // its round ends reach 2 further on both sides
    expect([(x ?? 0) - 2, (straight ?? 0) + 4]).toEqual([middle - (width ?? 0) / 2, width])
  })

  it('goes over into a page that has the whole screen from the start', () => {
    expect(readFileSync('mobile/capacitor.config.json', 'utf8')).toContain('"initialViewportFitValueHint": "cover"')
  })
})
