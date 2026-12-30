import { globSync, readFileSync } from 'node:fs'
import { ACCENT_IDS } from '@/config/accent'

type Colour = readonly [red: number, green: number, blue: number]

const BLUE_AT = 5
const LARGEST = 255

const APP = new URL('../../src/app/', import.meta.url)
const FILES = ['globals.css', ...globSync('styles/*.css', { cwd: APP })]

// What the screens share: the values and the rules of all of them.
export const css = FILES.map((file) => readFileSync(new URL(file, APP), 'utf8')).join('\n')

const [COLOURS = ''] = readFileSync(new URL('styles/colours.css', APP), 'utf8')
  .replaceAll(/\/\*[\s\S]*?\*\//g, '')
  .split('@media')
const BLOCK = /([^{}]+)\{([^{}]*)\}/g
const VALUE = /(--[\w-]+):\s*([^;]+);/g

export const THEMES = ['dark', 'light'] as const
export type Theme = (typeof THEMES)[number]

// Every colour of the app in both themes.
export const LOOKS = THEMES.flatMap((theme) => ACCENT_IDS.map((accent) => [theme, accent] as const))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The colour that a variable has under a theme and an accent, as the browser works it out, on whatever ground it lies.
export function colourIn(theme: Theme, accent: string): (name: string, on?: Colour) => Colour {
  const values = valuesIn(theme, accent)
  const filled = (text: string): string => {
    const next = text.replaceAll(/var\((--[\w-]+)\)/g, (_, name: string) => values.get(name) ?? missing(name))
    return next === text ? text : filled(next)
  }
  return (name, on = [0, 0, 0]) => painted(filled(`var(${name})`), on)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function missing(name: string): never {
  throw new Error(`${name} missing`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The later of two blocks that both hold counts, as in the stylesheet. Those behind an @media are for other wishes.
function valuesIn(theme: Theme, accent: string): Map<string, string> {
  const holds = new Set([
    ':root',
    '[data-theme]',
    '[data-accent]',
    `[data-theme='${theme}']`,
    `[data-accent='${accent}']`,
  ])
  const values = new Map<string, string>()
  for (const [, before = '', body = ''] of COLOURS.matchAll(BLOCK))
    if (before.split(',').some((selector) => holds.has(selector.trim())))
      for (const [, name = '', value = ''] of body.matchAll(VALUE)) values.set(name, value)
  return values
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function hex(value: string): Colour {
  const channel = (at: number): number => parseInt(value.slice(at, at + 2), 16)
  return [channel(1), channel(3), channel(BLUE_AT)]
}

// What the eye gets of a colour that lets the ground through.
const over = (top: Colour, ground: Colour, alpha: number): Colour => [
  top[0] * alpha + ground[0] * (1 - alpha),
  top[1] * alpha + ground[1] * (1 - alpha),
  top[2] * alpha + ground[2] * (1 - alpha),
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function painted(value: string, ground: Colour): Colour {
  const [, red, green, blue, alpha] = /rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/.exec(value) ?? []
  if (alpha) return over([Number(red), Number(green), Number(blue)], ground, Number(alpha))
  return value.startsWith('oklch') ? fromOklch(value) : hex(value)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// CSS Color 4, 10.12: lightness, strength and hue into red, green and blue, cut off where a screen has no such colour.
function fromOklch(value: string): Colour {
  const plain = value.replaceAll(
    /calc\(([\d.]+) \* ([\d.]+)\)/g,
    (_, a: string, b: string) => `${Number(a) * Number(b)}`,
  )
  const [light = NaN, strength = NaN, hue = NaN] = (plain.match(/[\d.]+/g) ?? []).map(Number)
  const [a, b] = [strength * Math.cos((hue * Math.PI) / 180), strength * Math.sin((hue * Math.PI) / 180)]
  const long = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const middle = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const short = (light - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    shown(4.0767416621 * long - 3.3077115913 * middle + 0.2309699292 * short),
    shown(-1.2684380046 * long + 2.6097574011 * middle - 0.3413193965 * short),
    shown(-0.0041960863 * long - 0.7034186147 * middle + 1.707614701 * short),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const shown = (linear: number): number => {
  const inside = Math.min(1, Math.max(0, linear))
  return LARGEST * (inside <= 0.0031308 ? 12.92 * inside : 1.055 * inside ** (1 / 2.4) - 0.055)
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
