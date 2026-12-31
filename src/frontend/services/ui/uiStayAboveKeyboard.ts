////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function uiStayAboveKeyboard(sheet: HTMLElement): () => void {
  const seen = window.visualViewport
  if (!seen) return () => undefined
  const fit = (): void => {
    const hidden = Math.max(0, window.innerHeight - seen.height - seen.offsetTop)
    const isKeyboard = hidden > 60
    sheet.style.setProperty('--kb', isKeyboard ? `${hidden}px` : '0px')
    sheet.style.setProperty('--vvh', `${seen.height}px`)
    sheet.toggleAttribute('data-keyboard', isKeyboard)
  }
  fit()
  seen.addEventListener('resize', fit)
  seen.addEventListener('scroll', fit)
  return () => {
    seen.removeEventListener('resize', fit)
    seen.removeEventListener('scroll', fit)
  }
}
