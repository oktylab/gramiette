import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { frame } from './frame.mjs'
import { pathText } from './outline.mjs'
import { drawing } from './drawing.mjs'

const DARK = '#1b1b1b'
const LIGHT = '#f3f3f3'
const HELP = `node show.mjs loop <name> [moments] [from] [to]   the loop at a glance, cut as in the app
node show.mjs large <name> <from> <to> [moments]  large, dark and light in turn
node show.mjs small <name>                       48 pixels, as in the app
node show.mjs rows <name> <name:from:to> ...     several icons, one row each
node show.mjs still <file.svg> <file.svg> ...    drawings side by side
node show.mjs parts <name>                       a drawing taken apart, its parts numbered`

const theme = () => readFileSync('icons/theme.css', 'utf8')
const iconOf = (name) => readFileSync([`raw/${name}.svg`, `icons/${name}.svg`].find(existsSync), 'utf8')
const words = (x, y, text, size = 12) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="#888" font-family="Noto Sans">${text}</text>`
const ground = (x, y, wide, high, colour) =>
  `<rect x="${x}" y="${y}" width="${wide}" height="${high}" fill="${colour}"/>`

function save(name, wide, high, content) {
  mkdirSync('out', { recursive: true })
  writeFileSync(
    `out/${name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}">${ground(0, 0, wide, high, DARK)}${content}</svg>`,
  )
  execFileSync('resvg', [`out/${name}.svg`, `out/${name}.png`], { stdio: 'inherit' })
  console.log(`out/${name}.png ${wide} x ${high}`)
}

let count = 0
function moment(svg, css, percent, x, y, size) {
  const picture = frame(svg, css, percent / 100, `m${count++}-`).replace(
    '<svg',
    `<svg width="${size}" height="${size}" overflow="hidden"`,
  )
  const edge = `<rect x="-0.5" y="-0.5" width="${size + 1}" height="${size + 1}" fill="none" stroke="#888" stroke-opacity="0.35"/>`
  return `<g transform="translate(${x} ${y})">${picture}${edge}</g>`
}

const steps = (moments, from, to, last) =>
  Array.from({ length: moments }, (_, i) => from + ((to - from) * i) / Math.max(1, last ? moments - 1 : moments))

function grid(name, moments, { columns, cell, size, turns }) {
  const svg = iconOf(name)
  const css = theme()
  return moments
    .map((percent, i) => {
      const x = (i % columns) * cell
      const y = Math.floor(i / columns) * cell
      const back = turns && i % 2 ? ground(x, y, cell, cell, LIGHT) : ''
      const inset = (cell - size) / 2
      return `${back}${words(x + 6, y + 14, `${percent.toFixed(1)}%`)}${moment(svg, css, percent, x + inset, y + inset + 6, size)}`
    })
    .join('')
}

const commands = {
  loop(name, moments = 24, from = 0, to = 100) {
    const content = grid(name, steps(+moments, +from, +to), { columns: 8, cell: 168, size: 128 })
    save(`${name}-loop`, 8 * 168, Math.ceil(moments / 8) * 168, content)
  },
  large(name, from = 0, to = 100, moments = 9) {
    const content = grid(name, steps(+moments, +from, +to, true), { columns: 3, cell: 420, size: 370, turns: true })
    save(`${name}-large`, 3 * 420, Math.ceil(moments / 3) * 420, content)
  },
  small(name) {
    const svg = iconOf(name)
    const css = theme()
    const pictures = steps(48, 0, 200).map((percent, i) =>
      moment(svg, css, percent % 100, (i % 12) * 60 + 6, Math.floor(i / 12) * 60 + 6, 48),
    )
    save(`${name}-small`, 720, 240, ground(0, 120, 720, 120, LIGHT) + pictures.join(''))
  },
  rows(...names) {
    const css = theme()
    const content = names.map((entry, row) => {
      const [name, from = 0, to = 100] = entry.split(':')
      const svg = iconOf(name)
      const y = row * 140
      const pictures = steps(14, +from, +to).map((percent, i) => moment(svg, css, percent, i * 126 + 5, y + 18, 116))
      return `${ground(0, y, 14 * 126, 140, row % 2 ? LIGHT : DARK)}${words(5, y + 13, name)}${pictures.join('')}`
    })
    save(`${names.map((entry) => entry.split(':')[0]).join('-')}-rows`, 14 * 126, names.length * 140, content.join(''))
  },
  still(...files) {
    const wide = files.length * 280
    const pictures = files.flatMap((file, i) => {
      const data = readFileSync(file).toString('base64')
      return [10, 290].map(
        (y) =>
          `<image x="${i * 280 + 10}" y="${y}" width="260" height="260" href="data:image/svg+xml;base64,${data}"/>`,
      )
    })
    save(
      `${files.map((file) => basename(file, '.svg')).join('-')}-still`,
      wide,
      560,
      ground(0, 280, wide, 280, LIGHT) + pictures.join(''),
    )
  },
  parts(name) {
    const { parts } = drawing(name)
    const flat = ({ fill }) => (fill.startsWith('url') ? '#c0c0c0' : fill)
    const path = (part, fill, opacity = 1, more = '') =>
      `<path d="${pathText(part.d)}" fill="${fill}" opacity="${opacity}"${more}/>`
    const ghost = parts.map((part) => path(part, '#555', 0.35)).join('')
    const cells = [
      words(4, 13, name) + parts.map((part) => path(part, flat(part), part.opacity)).join(''),
      ...parts.map(
        (part) =>
          words(4, 13, `${part.i}  ${part.fill}`) +
          ghost +
          path(part, flat(part), 1, ' stroke="#fff" stroke-width="0.7"'),
      ),
    ]
    const content = cells.map(
      (cell, i) => `<g transform="translate(${(i % 8) * 150} ${Math.floor(i / 8) * 150 + 10})">${cell}</g>`,
    )
    save(`${name}-parts`, 1200, Math.ceil(cells.length / 8) * 150 + 10, content.join(''))
    for (const { i, fill, box } of parts) console.log(i, fill, JSON.stringify(box))
  },
}

const [command, ...rest] = process.argv.slice(2)
if (commands[command] && rest.length) commands[command](...rest)
else console.log(HELP)
