// The names of the makers of the map stand on the sheet around `part`, however high it is.
export function sayHeight(part: HTMLElement | null): (() => void) | undefined {
  const sheet = part?.closest<HTMLElement>('.sheet')
  if (!sheet) return undefined
  const { style } = document.documentElement
  const observer = new ResizeObserver(() => style.setProperty('--sheet-high', `${sheet.offsetHeight}px`))
  observer.observe(sheet)
  return () => observer.disconnect()
}
