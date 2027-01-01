import { Fault } from '../../system/tools/Fault'
import { EMOJI_TEXT } from '../config/emojiText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toneOf(name: string, theme: ReadonlyMap<string, string>): string {
  const value = theme.get(name)
  if (value === undefined)
    throw new Fault(
      `The theme of the emoji has no ${name}.`,
      'Put it into data/emoji/theme.css, or the emoji in again.',
    )
  const [, main = '', lighter = '', stronger = '', turned = ''] = EMOJI_TEXT.toneFrom.exec(value) ?? []
  if (!main) return value
  const { light, chroma, hue } = lchOf(toneOf(main, theme))
  return hexOf({
    light: light + signed(lighter),
    chroma: chroma * Number(stronger),
    hue: hue + (signed(turned) * Math.PI) / 180,
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mixedTone(from: string, to: string, share: number): string {
  if (from === to) return from
  const [one, other] = [labOf(from), labOf(to)]
  const mixed = one.map((value, i) => value + ((other[i] ?? 0) - value) * share)
  const [light = 0, a = 0, b = 0] = mixed
  return hexOf({ light, chroma: Math.hypot(a, b), hue: Math.atan2(b, a) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Lch {
  light: number
  chroma: number
  hue: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lchOf(hex: string): Lch {
  const [light, a, b] = labOf(hex)
  return { light, chroma: Math.hypot(a, b), hue: Math.atan2(b, a) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function labOf(hex: string): [light: number, a: number, b: number] {
  const long = hex.length === 4 ? hex.replace(/[\da-f]/gi, '$&$&') : hex
  if (!/^#[\da-f]{6}$/i.test(long))
    throw new Fault(`${hex} is no colour the emoji are made of.`, 'Write it as #rrggbb in data/emoji/theme.css.')
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => linear(Number.parseInt(long.slice(at, at + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function hexOf({ light, chroma, hue }: Lch): string {
  const [a, b] = [chroma * Math.cos(hue), chroma * Math.sin(hue)]
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3
  const channels = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  return `#${channels
    .map((value) =>
      Math.round(gamma(value) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const signed = (text: string): number => Number(text.replace(' ', ''))

const linear = (value: number): number => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function gamma(value: number): number {
  const raised = value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055
  return Math.min(1, Math.max(0, raised))
}
