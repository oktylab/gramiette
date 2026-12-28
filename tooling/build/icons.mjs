import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { ROOT } from '../root.mjs'

const RES = 'mobile/android/app/src/main/res'
const LOGO = 'data/brand/logo'

const INK = '#f5f5f5'
const GROUND = '#0b0b0b'
const WHITE = '#FFFFFFFF'

// The mark on a grid of 1024: 560 wide, with its middle at 522, 512. The hole runs the other way round, which keeps it
// open.
const MARK = {
  path: 'M326 450A196 196 0 1 1 522 646H446V710A60 60 0 0 1 326 710ZM592 450A70 70 0 1 0 452 450A70 70 0 1 0 592 450Z',
  width: 560,
  x: 522,
  y: 512,
}
// how round the corners of the tile are, and the whole circle some launchers of Android 7 want
const CORNER = 228
const CIRCLE = 512
const PIXELS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The mark on its ground, 1024 wide.
function tile(corner, scale = 1) {
  const ground = `<rect width="1024" height="1024" rx="${corner}" fill="${GROUND}"/>`
  const place = `translate(512 512) scale(${scale}) translate(-${MARK.x} -${MARK.y})`
  const mark = `<g transform="${place}" fill="${INK}"><path d="${MARK.path}"/></g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${ground}${mark}</svg>`
}

const ofAndroid = (drawing) => `<?xml version="1.0" encoding="utf-8"?>
<!-- Drawn by tooling/build/icons.mjs. -->
${drawing}
`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A drawing `size` dp wide with the mark `width` dp wide in its middle.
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
      `        <path ${attributes({ fillColor: color, pathData: MARK.path })}/>`,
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

const picture = async (file, svg, pixels) =>
  write(file, await sharp(Buffer.from(svg)).resize(pixels, pixels).png({ compressionLevel: 9 }).toBuffer())

await write(`${LOGO}/portion-icon.svg`, tile(CORNER))
await write(
  `${LOGO}/portion-mark.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="232 222 580 580"><path d="${MARK.path}"/></svg>`,
)
await picture(`${LOGO}/portion-icon-512.png`, tile(CORNER), 512)
await picture('fastlane/metadata/android/en-US/images/icon.png', tile(CORNER), 512)
await picture('public/icons/icon-192.png', tile(CORNER), 192)
// larger, because the tab of a browser shows it 16 px wide
await picture('public/icons/favicon.png', tile(CORNER, 1.3), 64)

await write(`${RES}/drawable/ic_launcher_foreground.xml`, vector({ size: 108, width: 42, color: INK }))
await write(`${RES}/drawable/ic_launcher_monochrome.xml`, vector({ size: 108, width: 42, color: WHITE }))
await write(`${RES}/drawable/ic_stat_on.xml`, vector({ size: 24, width: 20, color: WHITE }))
// The launch screen follows the theme of the phone: ink on the ground of the page. The bar is the empty one of the boot
// screen, and stays inside the circle of 192 dp that Android shows of this picture.
const bar = { fillColor: '@color/ink', fillAlpha: '0.16', pathData: 'M96 210h96a2 2 0 0 1 0 4h-96a2 2 0 0 1 0-4Z' }
await write(`${RES}/drawable/splash_icon.xml`, vector({ size: 288, width: 84, color: '@color/ink', more: [bar] }))

const adaptive = ofAndroid(`<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>
</adaptive-icon>`)
await write(`${RES}/mipmap-anydpi-v26/ic_launcher.xml`, adaptive)
await write(`${RES}/mipmap-anydpi-v26/ic_launcher_round.xml`, adaptive)
// Android 7 knows only pictures
for (const [density, pixels] of Object.entries(PIXELS)) {
  await picture(`${RES}/mipmap-${density}/ic_launcher.png`, tile(CORNER), pixels)
  await picture(`${RES}/mipmap-${density}/ic_launcher_round.png`, tile(CIRCLE), pixels)
}
console.log('icons written')
