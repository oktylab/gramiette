const toLinear = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
const toGamma = (value) => (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055)
const channel = (value) => Math.min(1, Math.max(0, toGamma(Math.max(0, value))))

const RELATIVE = /^oklch\(from (\S+) calc\(l ([+-]) ([\d.]+)\) calc\(c \* ([\d.]+)\) calc\(h ([+-]) ([\d.]+)\)\)$/

export function labOf(hex) {
  const long = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  const [r, g, b] = [0, 2, 4].map((i) => toLinear(parseInt(long.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

export function hexOf([light, a, b]) {
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  return `#${rgb
    .map((value) =>
      Math.round(channel(value) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

export function lchOf(hex) {
  const [light, a, b] = labOf(hex)
  return [light, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360]
}

export const distance = (one, other) => {
  const second = labOf(other)
  return Math.hypot(...labOf(one).map((value, i) => value - second[i]))
}

export const mixed = (one, other, share) => {
  const second = labOf(other)
  return hexOf(labOf(one).map((value, i) => value + (second[i] - value) * share))
}

export function resolved(text) {
  const value = text.trim()
  if (value === 'white') return '#ffffff'
  if (value === 'black') return '#000000'
  const tone = RELATIVE.exec(value)
  if (!tone) return value
  const [light, chroma, hue] = lchOf(tone[1])
  const signed = (sign, size) => (sign === '-' ? -size : +size)
  const turned = ((hue + signed(tone[5], tone[6])) * Math.PI) / 180
  const strong = chroma * tone[4]
  return hexOf([light + signed(tone[2], tone[3]), strong * Math.cos(turned), strong * Math.sin(turned)])
}
