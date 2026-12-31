// node tools/beside.mjs burger 1f354 12 : Google's pictures above, ours below, same moments
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { still } from './frame.mjs'
const [name, code, n = 12, bg = '#1b1b1b', size = 150] = process.argv.slice(2), here = new URL('..', import.meta.url).pathname, S = +size
const svg = readFileSync(`${here}foods/${name}.svg`, 'utf8'), theme = readFileSync(`${here}foods/theme.css`, 'utf8'), loop = +/--loop:\s*([\d.]+)s/.exec(svg)[1], dir = `${here}out/g-${code}`
const webp = `${here}../icon-research/noto/webp/${code}.webp`, hasG = existsSync(webp)
if (hasG && !existsSync(dir)) { mkdirSync(dir, { recursive: true }); execFileSync('magick', [webp, '-coalesce', '-resize', '256x256', `${dir}/%03d.png`]) }
const info = hasG ? execFileSync('magick', ['identify', '-format', '%T ', webp]).toString().trim().split(' ').map(Number) : []; const total = info.reduce((a, b) => a + b, 0)
let a = '', b = ''; for (let i = 0; i < n; i++) { const p = i / n; if (hasG) { let s = 0, k = 0; while (k < info.length - 1 && s + info[k] <= p * total) s += info[k++]; a += `<image x="${i*S+8}" y="8" width="${S-16}" height="${S-16}" href="data:image/png;base64,${readFileSync(`${dir}/${String(k).padStart(3, '0')}.png`).toString('base64')}"/>` }
  b += `<g transform="translate(${i*S+8} ${S+8})">` + still(svg, theme, p * loop, { prefix: `f${i}-` }).replace('<svg', `<svg width="${S-16}" height="${S-16}" overflow="visible"`) + '</g>' }
writeFileSync(`${here}out/${name}-beside.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${n*S}" height="${2*S}"><rect width="100%" height="100%" fill="${bg}"/>${a}${b}</svg>`); execFileSync('resvg', [`${here}out/${name}-beside.svg`, `${here}out/${name}-beside.png`], { stdio: 'inherit' }); console.log('ok', name, loop + 's', 'google', total / 100 + 's', info.length, 'pictures')
