import { globSync, readFileSync } from 'node:fs'

type Colour = readonly [red: number, green: number, blue: number]

const BLUE_AT = 5
const LARGEST = 255

const APP = new URL('../../src/app/', import.meta.url)
const FILES = ['globals.css', ...globSync('styles/*.css', { cwd: APP })]

// What the screens share: the values and the rules of all of them.
export const css = FILES.map((file) => readFileSync(new URL(file, APP), 'utf8')).join('\n')

const from = (start: string, end: string): string => css.slice(css.indexOf(start), css.indexOf(end))
export const dark = from(':root {', ":root[data-theme='light']")
export const light = from(":root[data-theme='light']", '@media (prefers-color-scheme: light)')
export const lightAuto = from('@media (prefers-color-scheme: light)', '@media (prefers-contrast: more)')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The value of a variable inside one block of the stylesheet.
export function token(block: string, name: string): string {
  const value = new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1]
  if (!value) throw new Error(`${name} missing`)
  return value.trim()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function hex(value: string): Colour {
  const channel = (at: number): number => parseInt(value.slice(at, at + 2), 16)
  return [channel(1), channel(3), channel(BLUE_AT)]
}

// What the eye gets of a colour that lets the ground through.
export const over = (top: Colour, ground: Colour, alpha: number): Colour => [
  top[0] * alpha + ground[0] * (1 - alpha),
  top[1] * alpha + ground[1] * (1 - alpha),
  top[2] * alpha + ground[2] * (1 - alpha),
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function painted(value: string, ground: Colour): Colour {
  const [, red, green, blue, alpha] = /rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/.exec(value) ?? []
  return alpha ? over([Number(red), Number(green), Number(blue)], ground, Number(alpha)) : hex(value)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function luminance(colour: Colour): number {
  const [red, green, blue] = colour
  const linear = (channel: number): number => {
    const share = channel / LARGEST
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The contrast of the WCAG, 1 to 21.
export function contrast(a: Colour, b: Colour): number {
  const [first, second] = [luminance(a), luminance(b)]
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}
