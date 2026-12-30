export const TEXT_ORDER = ['smallest', 'small', 'default', 'large', 'larger', 'largest'] as const
export type TextSize = (typeof TEXT_ORDER)[number]

// A pick is a pick: it does not multiply with the text size of the phone. Only the default follows the phone, and no
// further than the picks go, so the layouts that were checked hold.
const PICKS = { smallest: 0.82, small: 0.9, large: 1.12, larger: 1.25, largest: 1.4 } as const satisfies Record<
  Exclude<TextSize, 'default'>,
  number
>

// The font of an iPhone, in the size the person set there. Elsewhere the browser scales the page by itself.
const APPLE = { font: '-apple-system-body', usualPx: 17 } as const

export type Browser = Window & typeof globalThis

const pageWindow = (): Browser | null => (typeof window === 'undefined' ? null : window)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Pages are also drawn without a browser, for the shapes that the app comes with.
export function followsSystemText(browser: Browser | null = pageWindow()): boolean {
  return !!browser && browser.CSS.supports('font', APPLE.font)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the text on the page is multiplied with.
export function textScaleFor(size: TextSize, browser: Browser | null = pageWindow()): number {
  if (size !== 'default') return PICKS[size]
  const px = browser && followsSystemText(browser) ? applePx(browser) : APPLE.usualPx
  // no size at all when the browser gives none
  if (!(px > 0)) return 1
  const scale = Math.round((px / APPLE.usualPx) * 100) / 100
  return Math.min(Math.max(scale, PICKS.smallest), PICKS.largest)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Measured on an element of its own: writing `font` on the root would wipe the size the person picked.
function applePx(browser: Browser): number {
  const { document } = browser
  const probe = document.createElement('span')
  Object.assign(probe.style, { font: APPLE.font, position: 'absolute', visibility: 'hidden' })
  document.documentElement.appendChild(probe)
  const { fontSize } = browser.getComputedStyle(probe)
  probe.remove()
  return parseFloat(fontSize)
}
