import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { ROOT } from '../root.mjs'
import { exportsOf } from './exportsOf.mjs'

const RES = 'mobile/android/app/src/main/res'
const LOGO = 'src/data/brand/logo'

const WHITE = '#FFFFFFFF'

// The mark on a grid of 256: 220 wide, with its middle at 128, 126.
const { MARK: PARTS, GROUND } = await exportsOf('src/config/mark.ts')
const MARK = { width: 220, x: 128, y: 126 }
// below this many pixels the outermost marks get a stronger yellow
const SMALL = 96
// how round the corners of the tile are, and the whole circle some launchers of Android 7 want
const CORNER = 57
const CIRCLE = 128
// the mark is a little smaller there, for the outermost marks need air too
const IN_CIRCLE = 0.88
const PIXELS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The mark on its ground, 256 wide.
function tile(corner, { scale = 1, isSmall = false } = {}) {
  const ground = `<rect width="256" height="256" rx="${corner}" fill="${GROUND}"/>`
  const place = `translate(128 128) scale(${scale}) translate(-128 -128)`
  const parts = PARTS.map(({ path, tone, smallTone }) => `<path fill="${isSmall ? smallTone : tone}" d="${path}"/>`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 256 256">${ground}<g transform="${place}">${parts.join('')}</g></svg>`
}

const ofAndroid = (drawing) => `<?xml version="1.0" encoding="utf-8"?>
<!-- Drawn by tooling/build/icons.mjs. -->
${drawing}
`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A drawing `size` dp wide with the mark `width` dp wide in its middle; without a colour in its own ones.
function vector({ size, width, color, more = [] }) {
  const scale = width / MARK.width
  const short = (value) => Math.round(value * 1000) / 1000
  const group = {
    scaleX: short(scale),
    scaleY: short(scale),
    translateX: short(size / 2 - MARK.x * scale),
    translateY: short(size / 2 - MARK.y * scale),
  }
  const picture = { width: `${size}dp`, height: `${size}dp`, viewportWidth: size, viewportHeight: size }
  return ofAndroid(
    [
      `<vector xmlns:android="http://schemas.android.com/apk/res/android" ${attributes(picture)}>`,
      `    <group ${attributes(group)}>`,
      ...PARTS.map(({ path, strength, tone }) => {
        const look = color ? { fillColor: color, fillAlpha: strength } : { fillColor: tone }
        return `        <path ${attributes({ ...look, pathData: path })}/>`
      }),
      '    </group>',
      ...more.map((path) => `    <path ${attributes(path)}/>`),
      '</vector>',
    ].join('\n'),
  )
}

const attributes = (values) =>
  Object.entries(values)
    .map(([name, value]) => `android:${name}="${value}"`)
    .join(' ')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function write(file, content) {
  await mkdir(path.dirname(path.join(ROOT, file)), { recursive: true })
  await writeFile(path.join(ROOT, file), content)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const picture = async (file, corner, pixels, scale = 1) => {
  const svg = Buffer.from(tile(corner, { scale, isSmall: pixels <= SMALL }))
  await write(file, await sharp(svg).resize(pixels, pixels).png({ compressionLevel: 9 }).toBuffer())
}

const inOneColour = PARTS.map(({ path, strength }) => `<path fill-opacity="${strength}" d="${path}"/>`).join('')
await write(`${LOGO}/icon.svg`, tile(CORNER))
await write(`${LOGO}/mark.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="12 10 232 232">${inOneColour}</svg>`)
await picture(`${LOGO}/icon-512.png`, CORNER, 512)
await picture('mobile/android/app/fastlane/metadata/android/en-US/images/icon.png', CORNER, 512)
await picture('public/icons/icon-192.png', CORNER, 192)
// larger, because the tab of a browser shows it 16 px wide
await picture('public/icons/favicon.png', CORNER, 64, 1.1)

await write(`${RES}/drawable/ic_launcher_foreground.xml`, vector({ size: 108, width: 58.8 }))
await write(`${RES}/drawable/ic_launcher_monochrome.xml`, vector({ size: 108, width: 58.8, color: WHITE }))
await write(`${RES}/drawable/ic_stat_on.xml`, vector({ size: 24, width: 22, color: WHITE }))
// The launch screen follows the theme of the phone: ink on the ground of the page. The bar is the empty one of the boot
// screen, and stays inside the circle of 192 dp that Android shows of this picture.
const bar = { fillColor: '@color/ink', fillAlpha: '0.16', pathData: 'M96 210h96a2 2 0 0 1 0 4h-96a2 2 0 0 1 0-4Z' }
await write(`${RES}/drawable/splash_icon.xml`, vector({ size: 288, width: 110, color: '@color/ink', more: [bar] }))

const adaptive = ofAndroid(`<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>
</adaptive-icon>`)
await write(`${RES}/mipmap-anydpi-v26/ic_launcher.xml`, adaptive)
await write(`${RES}/mipmap-anydpi-v26/ic_launcher_round.xml`, adaptive)
// Android 7 knows only pictures
for (const [density, pixels] of Object.entries(PIXELS)) {
  await picture(`${RES}/mipmap-${density}/ic_launcher.png`, CORNER, pixels)
  await picture(`${RES}/mipmap-${density}/ic_launcher_round.png`, CIRCLE, pixels, IN_CIRCLE)
}
console.log('icons written')
