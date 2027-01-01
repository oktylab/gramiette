import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { frame, readCss, readSvg, usualCurve } from './frame.mjs'
import { PICTURES } from './moves.mjs'

const HEAVIEST = 45_000
const SHORTEST = 1.2
const LONGEST = 3.4
const SIZE = 96
const CELL = 100
const COLUMNS = 10
const MOVES = 60
const STILL = 6
const LONG_STILL = 0.5
const JUMP = 0.45
const MAY_FADE = /steam|smoke|wisp|mist|vapou?r|shine|gleam|glint|light|shade/

const drawn = (node) => (node.tag === 'path' ? 1 : 0) + node.kids.reduce((sum, kid) => sum + drawn(kid), 0)

function rulesBroken(svg) {
  const found = []
  const root = readSvg(svg)
  const { rules, movements } = readCss(root.css)
  const all = drawn(root)
  const carried = new Map()
  const count = (node) => {
    for (const name of (node.attrs.class ?? '').split(' '))
      carried.set(name, Math.max(carried.get(name) ?? 0, drawn(node)))
    node.kids.forEach(count)
  }
  count(root)

  for (const [name, keys] of Object.entries(movements)) {
    const using = rules.filter(({ css }) => css.animation?.split(/[\s,]+/).includes(name))
    const users = using.map(({ selector }) => selector.slice(1))
    const usual = using.length ? usualCurve(using[0].css.animation, name) : 'linear'
    const carriesAll = users.some((user) => (carried.get(user) ?? 0) > all * 0.6)
    for (const [i, { at, css }] of keys.entries()) {
      const before = keys[i - 1]
      const held = before && (before.css['animation-timing-function'] ?? usual).startsWith('steps')
      const moment = before && `${(before.at * 100).toFixed(1)} to ${(at * 100).toFixed(1)}%`
      if (css.scale) {
        const [wide, high = wide] = css.scale.split(' ').map(Number)
        const [wasWide, wasHigh = wasWide] = (before?.css.scale ?? css.scale).split(' ').map(Number)
        if (carriesAll && wide < 0.96 && high < 0.96)
          found.push(`the whole thing shrinks: ${name} at ${(at * 100).toFixed(1)}%`)
        if (!held && Math.max(wide, high) < 0.15 && Math.max(wasWide, wasHigh) > 0.3)
          found.push(`shrinks to nothing: ${name}, ${moment}`)
        if (!held && Math.max(wasWide, wasHigh) < 0.15 && Math.max(wide, high) > 0.3)
          found.push(`grows from nothing: ${name}, ${moment}`)
      }
      if (css.opacity && before && !held && !MAY_FADE.test(name) && Math.abs(css.opacity - before.css.opacity) > 0.3) {
        found.push(`fades: ${name}, ${moment}`)
      }
    }
  }
  const seconds = parseFloat(/--loop:\s*([\d.]+)s/.exec(svg)[1])
  if (svg.length > HEAVIEST) found.push(`${svg.length} bytes, at most ${HEAVIEST}`)
  if (seconds < SHORTEST || seconds > LONGEST)
    found.push(`the loop takes ${seconds} s, ${SHORTEST} to ${LONGEST} is right`)
  return { found, seconds }
}

function changes(name, svg, theme, seconds) {
  const total = Math.round(seconds * PICTURES)
  const wide = COLUMNS * CELL
  const high = Math.ceil((total + 1) / COLUMNS) * CELL
  const place = (i) => [(i % COLUMNS) * CELL, Math.floor(i / COLUMNS) * CELL]
  const pictures = Array.from({ length: total + 1 }, (_, i) => {
    const [x, y] = place(i)
    const size = `<svg x="${x}" y="${y}" width="${SIZE}" height="${SIZE}" overflow="hidden"`
    return frame(svg, theme, Math.min(i / total, 0.9999), `c${i}-`).replace('<svg', size)
  })
  mkdirSync('out', { recursive: true })
  const file = `out/${name}-check`
  writeFileSync(
    `${file}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}"><rect width="100%" height="100%" fill="#808080"/>${pictures.join('')}</svg>`,
  )
  execFileSync('resvg', [`${file}.svg`, `${file}.png`])
  const pixels = execFileSync('magick', [`${file}.png`, '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 28 })
  rmSync(`${file}.svg`)
  rmSync(`${file}.png`)
  return Array.from({ length: total }, (_, i) => {
    const [ax, ay] = place(i)
    const [bx, by] = place(i + 1)
    let changed = 0
    for (let y = 0; y < CELL; y++) {
      for (let x = 0; x < CELL; x++) {
        const a = ((ay + y) * wide + ax + x) * 3
        const b = ((by + y) * wide + bx + x) * 3
        const far = [0, 1, 2].reduce((sum, k) => sum + Math.abs(pixels[a + k] - pixels[b + k]), 0)
        if (far > MOVES) changed++
      }
    }
    return changed
  })
}

let failed = false
const names = process.argv.slice(2)
if (!names.length)
  console.log('node check.mjs <name> ...   broken rules a machine can see, and how much moves from picture to picture')
for (const name of names) {
  const svg = readFileSync([`raw/${name}.svg`, `icons/${name}.svg`].find(existsSync), 'utf8')
  const { found, seconds } = rulesBroken(svg)
  const moves = changes(name, svg, readFileSync('icons/theme.css', 'utf8'), seconds)
  const percent = (i) => `${((i / moves.length) * 100).toFixed(1)}%`
  const most = Math.max(...moves)
  if (names.length === 1)
    moves.forEach((value, i) =>
      console.log(percent(i).padStart(6), String(value).padStart(5), '#'.repeat(Math.round((value / most) * 50))),
    )
  for (let i = 0, start = 0; i <= moves.length; i++) {
    if (moves[i] <= STILL) continue
    if ((i - start) / PICTURES > LONG_STILL)
      console.log(
        `  still for ${((i - start) / PICTURES).toFixed(2)} s, ${percent(start)} to ${percent(i)}: right at rest, wrong in the act`,
      )
    start = i + 1
  }
  moves.forEach((value, i) => {
    const near = Math.max(moves[i - 1] ?? 0, moves[i + 1] ?? 0)
    if (value > most * JUMP && near < value * 0.25)
      console.log(`  a jump at ${percent(i)}: is it a bite or a blow, or does something pop?`)
  })
  console.log(`${found.length ? 'BROKEN' : 'clean '} ${name}`)
  for (const one of found) console.log(`  ${one}`)
  failed ||= found.length > 0
}
process.exitCode = failed ? 1 : 0
