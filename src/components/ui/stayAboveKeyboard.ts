// Less than this is a bar of the browser that comes and goes, not a keyboard.
const KEYBOARD_PX = 60

// The visual viewport tells how much of the screen the keyboard hides, and the sheet is lifted by that.
export function stayAboveKeyboard(sheet: HTMLElement): () => void {
  const seen = window.visualViewport
  if (!seen) return () => undefined
  const fit = (): void => {
    const hidden = Math.max(0, window.innerHeight - seen.height - seen.offsetTop)
    const isKeyboard = hidden > KEYBOARD_PX
    sheet.style.setProperty('--kb', isKeyboard ? `${hidden}px` : '0px')
    sheet.style.setProperty('--vvh', `${seen.height}px`)
    sheet.classList.toggle('kb', isKeyboard)
  }
  fit()
  seen.addEventListener('resize', fit)
  seen.addEventListener('scroll', fit)
  return () => {
    seen.removeEventListener('resize', fit)
    seen.removeEventListener('scroll', fit)
  }
}
