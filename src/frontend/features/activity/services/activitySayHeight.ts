////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activitySayHeight(part: HTMLElement | null): (() => void) | undefined {
  const sheet = part?.closest<HTMLElement>('[data-sheet]')
  if (!sheet) return undefined
  const { style } = document.documentElement
  const observer = new ResizeObserver(() => style.setProperty('--sheet-high', `${sheet.offsetHeight}px`))
  observer.observe(sheet)
  return () => observer.disconnect()
}
