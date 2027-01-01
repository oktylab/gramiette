import type { LookBrowser } from '@/frontend/services/look/lookTextSize'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface StubbedPage {
  browser: LookBrowser
  style: Map<string, string>
  classes: Set<string>
  attributes: Map<string, string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubPage({
  asksForLess = false,
  applePx,
}: { asksForLess?: boolean; applePx?: number | undefined } = {}): StubbedPage {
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
      fontSize: `${element.style.font === '-apple-system-body' ? applePx : 16}px`,
    }),
    CSS: { supports: (_: string, value: string) => applePx !== undefined && value === '-apple-system-body' },
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- nobody writes a whole Window
  return { browser: browser as unknown as LookBrowser, style, classes, attributes }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
