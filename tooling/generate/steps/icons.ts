import { ANDROID_RES, DENSITIES, LOGO, STORE_ICON, TILE, WHITE } from '../config/icons'
import type { GeneratedFile } from './generated'
import { adaptiveIcon, markInOneColour, pictureOf, tile, vector } from './iconDrawings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function generatedIcons(): Promise<GeneratedFile[]> {
  return [...drawnIcons(), ...(await Promise.all(pictures()))]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function drawnIcons(): GeneratedFile[] {
  return [
    { file: `${LOGO}/icon.svg`, content: tile(TILE.corner) },
    { file: `${LOGO}/mark.svg`, content: markInOneColour() },
    { file: `${ANDROID_RES}/drawable/ic_launcher_foreground.xml`, content: vector({ size: 108, width: 58.8 }) },
    {
      file: `${ANDROID_RES}/drawable/ic_launcher_monochrome.xml`,
      content: vector({ size: 108, width: 58.8, color: WHITE }),
    },
    { file: `${ANDROID_RES}/drawable/ic_stat_on.xml`, content: vector({ size: 24, width: 22, color: WHITE }) },
    {
      file: `${ANDROID_RES}/drawable/splash_icon.xml`,
      content: vector({ size: 288, width: 110, color: '@color/ink' }),
    },
    { file: `${ANDROID_RES}/mipmap-anydpi-v26/ic_launcher.xml`, content: adaptiveIcon() },
    { file: `${ANDROID_RES}/mipmap-anydpi-v26/ic_launcher_round.xml`, content: adaptiveIcon() },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pictures(): Promise<GeneratedFile>[] {
  return [
    pictureOf(`${LOGO}/icon-512.png`, { corner: TILE.corner, pixels: 512 }),
    pictureOf(STORE_ICON, { corner: TILE.corner, pixels: 512 }),
    pictureOf('public/icons/icon-192.png', { corner: TILE.corner, pixels: 192 }),
    pictureOf('public/icons/favicon.png', { corner: TILE.corner, pixels: 64, scale: 1.1 }),
    ...Object.entries(DENSITIES).flatMap(([density, pixels]) => [
      pictureOf(`${ANDROID_RES}/mipmap-${density}/ic_launcher.png`, { corner: TILE.corner, pixels }),
      pictureOf(`${ANDROID_RES}/mipmap-${density}/ic_launcher_round.png`, {
        corner: TILE.circle,
        pixels,
        scale: TILE.inCircle,
      }),
    ]),
  ]
}
