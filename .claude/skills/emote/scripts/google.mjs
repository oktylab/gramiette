import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolved } from './colour.mjs'
import { convert } from './convert.mjs'

const MOVING = 'https://googlefonts.github.io/noto-emoji-animation/data/api.json'
const FILM = (code) => `https://fonts.gstatic.com/s/e/notoemoji/latest/${code}/lottie.json`
const META = 'https://api.github.com/repos/googlefonts/emoji-metadata/contents'
const WORDS = (file) => `https://raw.githubusercontent.com/googlefonts/emoji-metadata/main/${file}`
const DRAWING = (file) => `https://raw.githubusercontent.com/googlefonts/noto-emoji/main/2D/svg/${file}`
const LIBRARY = process.env.LIBRARY ?? new URL('../../library/', import.meta.url).pathname
const SKIN = /1f3f[b-f]/

const USAGE = `node google.mjs find <word> <word> ...    what Google has, asked live
node google.mjs take <code> <name>        fetches it: the drawing to noto-static/<name>.svg, the film to raw/<name>.svg`

async function ask(url) {
  const answer = await fetch(url, { headers: { 'user-agent': 'curl' }, signal: AbortSignal.timeout(20_000) })
  if (!answer.ok) throw new Error(`${answer.status} ${url}`)
  return answer
}

const codeOf = (base) => base.map((one) => one.toString(16)).join('_')
const bare = (code) => code.replaceAll('_fe0f', '')
const fileOf = (code) => {
  const parts = bare(code).split('_')
  return `emoji_u${parts.map((part) => part.padStart(4, '0')).join('_')}.svg`
}
const saysOf = (list) => list.map((word) => word.replaceAll(':', '').replaceAll('-', ' '))

async function newestWords() {
  const files = (await (await ask(META)).json()).map(({ name }) => name)
  const newest = files
    .filter((name) => /^emoji_\d+_\d+_ordering\.json$/.test(name))
    .sort((a, b) => parseFloat(b.slice(6).replace('_', '.')) - parseFloat(a.slice(6).replace('_', '.')))[0]
  return (await ask(WORDS(newest))).json()
}

async function live() {
  const [{ icons }, groups] = await Promise.all([ask(MOVING).then((answer) => answer.json()), newestWords()])
  const found = new Map()
  for (const { group, emoji } of groups) {
    for (const { base, shortcodes } of emoji)
      found.set(bare(codeOf(base)), { code: codeOf(base), folder: group, words: saysOf(shortcodes), moving: false })
  }
  for (const { codepoint, tags, categories } of icons) {
    if (SKIN.test(codepoint)) continue
    const words = [...new Set([...saysOf(tags), ...(found.get(bare(codepoint))?.words ?? [])])]
    found.set(bare(codepoint), { code: codepoint, folder: categories[0], words, moving: true })
  }
  return [...found.values()]
}

function kept() {
  if (!existsSync(`${LIBRARY}index.json`)) throw new Error(`no connection, and no library at ${LIBRARY}`)
  return JSON.parse(readFileSync(`${LIBRARY}index.json`, 'utf8')).filter(({ skin }) => !skin)
}

async function everything() {
  try {
    return { list: await live(), from: 'Google, asked just now' }
  } catch (error) {
    console.log(`Google does not answer (${error.message}).`)
    return { list: kept(), from: 'THE LIBRARY ON THE DISK, NOT GOOGLE: something new may be missing, say so' }
  }
}

async function find(wanted) {
  const { list, from } = await everything()
  console.log(`Asked: ${from}. ${list.length} pictures, ${list.filter(({ moving }) => moving).length} of them move.`)
  for (const word of wanted) {
    const search = word.toLowerCase().replaceAll('-', ' ')
    const hits = list.filter(({ words }) => words.some((one) => one.toLowerCase().includes(search)))
    console.log(`\n${word}: ${hits.length || 'nothing'}`)
    for (const { code, moving, words } of hits)
      console.log(`  ${moving ? 'MOVES' : 'still'}  ${code}  ${words.join(', ')}`)
  }
}

async function takeLive(code, name, moving) {
  writeFileSync(`noto-static/${name}.svg`, await (await ask(DRAWING(fileOf(code)))).text())
  if (!moving) return []
  const { svg, notes, seconds } = convert(await (await ask(FILM(code))).json(), name)
  writeFileSync(`raw/${name}.svg`, svg)
  return [`${seconds} s, ${Buffer.byteLength(svg)} bytes`, ...notes.map((note) => `NOT TAKEN OVER: ${note}`)]
}

function takeKept(code, name) {
  const one = kept().find((icon) => bare(icon.code) === bare(code))
  if (!one) throw new Error(`the library has no ${code}`)
  const svg = readFileSync(`${LIBRARY}${one.file}`, 'utf8')
  writeFileSync(
    one.moving ? `raw/${name}.svg` : `noto-static/${name}.svg`,
    one.moving ? inPlainColours(svg, one.name, name) : svg,
  )
  return ['taken from the library']
}

function inPlainColours(svg, was, name) {
  const tones = new Map()
  for (const [, tone, value] of readFileSync(`${LIBRARY}theme.css`, 'utf8').matchAll(
    /(--emoji-[a-z]+(?:-\d+)?):\s*([^;]+);/g,
  ))
    tones.set(tone, resolved(value.replace(/var\(([\w-]+)\)/, (_, main) => tones.get(main))))
  const plain = svg.replace(/var\((--emoji-[a-z]+(?:-\d+)?)\)/g, (text, tone) =>
    /^#/.test(tones.get(tone)) ? tones.get(tone) : text,
  )
  return plain.replace(new RegExp(`(?<=[\\s".#,])n?${was}(?=[-\\s"{)])`, 'g'), name)
}

async function take(code, name) {
  for (const folder of ['stories', 'drawings', 'raw', 'icons', 'noto-static']) mkdirSync(folder, { recursive: true })
  const { list, from } = await everything()
  const one = list.find((icon) => bare(icon.code) === bare(code))
  if (!one) throw new Error(`there is no ${code}`)
  const said = from.startsWith('Google') ? await takeLive(one.code, name, one.moving) : takeKept(one.code, name)
  console.log(`${name}: ${one.moving ? 'moves' : 'a still drawing, animate it'} (${one.words[0]}). ${said.join('. ')}`)
  console.log('Credit: Noto Emoji by Google' + (one.moving ? ', the moving ones under CC BY 4.0' : ''))
}

const [what, ...rest] = process.argv.slice(2)
if (what === 'find' && rest.length) await find(rest)
else if (what === 'take' && rest.length === 2 && /^[a-z][a-z-]*$/.test(rest[1])) await take(...rest)
else console.log(USAGE)
