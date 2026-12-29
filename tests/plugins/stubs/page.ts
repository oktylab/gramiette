import type { Browser } from '@/page/app/look/textSize'

const APPLE_BODY = '-apple-system-body'

export interface StubbedPage {
  browser: Browser
  style: Map<string, string>
  classes: Set<string>
  attributes: Map<string, string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A window with as much of a document as the text size and the motion need. `applePx`: the size an iPhone writes text in.
export function stubPage({
  asksForLess = false,
  applePx,
}: { asksForLess?: boolean; applePx?: number } = {}): StubbedPage {
  const style = new Map<string, string>()
  const classes = new Set<string>()
  const attributes = new Map<string, string>()
  const documentElement = {
    style: styleOf(style),
    classList: {
      add: (name: string) => classes.add(name),
      toggle: (name: string, isOn: boolean) => (isOn ? classes.add(name) : classes.delete(name)),
    },
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    appendChild: () => undefined,
  }
  const browser = {
    document: { documentElement, createElement: () => ({ style: {}, remove: () => undefined }) },
    matchMedia: (query: string) => ({ media: query, matches: asksForLess && query.includes('reduce') }),
    getComputedStyle: (element: { style: { font?: string } }) => ({
      fontSize: `${element.style.font === APPLE_BODY ? applePx : 16}px`,
    }),
    CSS: { supports: (_: string, value: string) => applePx !== undefined && value === APPLE_BODY },
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- nobody writes a whole Window
  return { browser: browser as unknown as Browser, style, classes, attributes }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// As in a browser, writing `font` takes the size away too.
function styleOf(values: Map<string, string>): object {
  return {
    get font() {
      return values.get('font') ?? ''
    },
    set font(value: string) {
      values.delete('font-size')
      if (value) values.set('font', value)
      else values.delete('font')
    },
    get fontSize() {
      return values.get('font-size') ?? ''
    },
    set fontSize(value: string) {
      values.set('font-size', value)
    },
    setProperty: (name: string, value: unknown) => values.set(name, String(value)),
    removeProperty: (name: string) => values.delete(name),
  }
}
