import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { distance, lchOf, resolved } from './colour.mjs'
import { round3 } from './outline.mjs'

const SAME = 0.013
const FROM = process.env.FROM ?? 'raw'
const TO = process.env.TO ?? 'icons'
const THEME = process.env.THEME ?? 'icons/theme.css'
const TONE = /(--emoji-[a-z]+(?:-\d+)?):\s*([^;]+);/g
const END = '\n\n  overflow: hidden;'

let theme = readFileSync(THEME, 'utf8')
const tones = new Map()
for (const [, name, value] of theme.matchAll(TONE)) {
  const colour = resolved(value.replace(/var\(([\w-]+)\)/, (_, main) => tones.get(main)))
  if (/^#[0-9a-f]{6}$/.test(colour)) tones.set(name, colour)
}

function familyOf(colour) {
  const [light, chroma, hue] = lchOf(colour)
  if (chroma < 0.032) return 'grey'
  if (hue > 335 || hue < 12) return 'pink'
  if (hue < 38) return chroma < 0.1 ? 'brown' : 'red'
  if (hue < 72) return (light < 0.62 && chroma < 0.13) || (chroma < 0.075 && light < 0.75) ? 'brown' : 'orange'
  if (hue < 105) return 'yellow'
  if (hue < 175) return 'green'
  return hue < 275 ? 'blue' : 'purple'
}

const signed = (value) => `${value < 0 ? '-' : '+'} ${Math.abs(value)}`

function written(colour, family) {
  if (family === 'grey') return colour
  const [light, chroma, hue] = lchOf(colour)
  const [mainLight, mainChroma, mainHue] = lchOf(tones.get(`--emoji-${family}`))
  const turn = ((hue - mainHue + 540) % 360) - 180
  const parts = [
    `calc(l ${signed(round3(light - mainLight))})`,
    `calc(c * ${round3(chroma / mainChroma)})`,
    `calc(h ${signed(+turn.toFixed(1))})`,
  ]
  return `oklch(from var(--emoji-${family}) ${parts.join(' ')})`
}

let added = 0
function toneOf(colour) {
  const [near, far] = [...tones].reduce(
    (best, [name, tone]) => {
      const apart = distance(colour, tone)
      return apart < best[1] ? [name, apart] : best
    },
    ['', Infinity],
  )
  if (far < SAME) return near
  const family = familyOf(colour)
  const numbers = [...tones.keys()]
    .filter((name) => name.startsWith(`--emoji-${family}-`))
    .map((name) => +name.split('-').at(-1))
  const name = `--emoji-${family}-${Math.max(0, ...numbers) + 1}`
  theme = theme.replace(END, () => `\n  ${name}: ${written(colour, family)};${END}`)
  tones.set(name, colour)
  added++
  return name
}

const wanted = process.argv.slice(2)
const all = readdirSync(FROM)
  .filter((file) => file.endsWith('.svg'))
  .map((file) => file.slice(0, -4))
const names = all.filter((name) => !wanted.length || wanted.includes(name))
mkdirSync(TO, { recursive: true })
let dyed = 0
for (const name of names) {
  const svg = readFileSync(`${FROM}/${name}.svg`, 'utf8')
  const masks = [...svg.matchAll(/<mask[\s\S]*?<\/mask>/g)].join('')
  const inMask = new Set([...masks.matchAll(/class="([^"]+)"/g)].flatMap(([, list]) => list.split(' ')))
  const out = svg.replace(/([.\w%,-]+)(\s*\{)([^{}]*)\}/g, (_, rule, open, body) => {
    const css = body.replace(/(fill|stroke|stop-color): ?(#[0-9a-f]{6})/g, (text, property, colour) => {
      if (inMask.has(rule.slice(1)) && /^#(0{6}|f{6})$/.test(colour)) return text
      dyed++
      return `${property}: var(${toneOf(colour)})`
    })
    return `${rule}${open}${css}}`
  })
  writeFileSync(`${TO}/${name}.svg`, out)
}
writeFileSync(process.env.THEME_TO ?? THEME, theme)
console.log(`${names.length} icons, ${dyed} colours turned into tones, ${added} new tones, ${tones.size} in all`)
